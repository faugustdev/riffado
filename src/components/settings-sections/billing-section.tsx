"use client";

import { Download, ExternalLink, Loader2, Receipt } from "lucide-react";
import posthog from "posthog-js";
import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { DotNumber, UsageReadout } from "@/components/settings/dot-meter";
import { shortBytes, splitBytes } from "@/components/settings/format-usage";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsRow, SettingsRows } from "@/components/settings/toggle-row";
import { Button } from "@/components/ui/button";
import { FilterGroup } from "@/components/ui/filter-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot, type StatusTone } from "@/components/ui/status-dot";
import { toast } from "@/lib/toast";

interface CatalogPrice {
    currency: "usd" | "eur";
    interval: "month" | "year";
    displayAmount: string | null;
    available: boolean;
}

type PriceCatalogSide = Record<"usd" | "eur", CatalogPrice | null>;

type BillingInterval = "month" | "year";

interface BillingState {
    enabled: boolean;
    /** Resolved the same way checkout resolves currency, so the pre-purchase
     * estimate below always matches what Stripe will actually charge.
     * Resolved separately per tier -- monthly (founding or standard,
     * whichever is currently active) and annual can have different
     * configured currency availability. */
    resolvedCurrency?: { monthly: "usd" | "eur"; annual: "usd" | "eur" };
    plan: "self_host" | "hosted_free" | "hosted_pro";
    planTransitionUntil: string | null;
    foundingMember: boolean;
    everPaidAt: string | null;
    grace: {
        deletionAt: string;
        path: "trial" | "paid";
    } | null;
    entitlements: {
        maxStorageBytes: number | null;
        maxDevices: number | null;
        monthlyMynahSeconds: number;
    };
    usage: {
        storageBytes: number;
        monthlyMynahSecondsRemaining: number;
        monthlyMynahGrantResetAt: string | null;
    };
    pricing: {
        monthly: {
            founding: PriceCatalogSide;
            standard: PriceCatalogSide;
            foundingAvailability?: {
                capacity: number;
                claimed: number;
                reserved: number;
                remaining: number;
            };
        };
        annual: PriceCatalogSide;
    };
    subscription: {
        id: string;
        status: string;
        nextPaymentAt: string | null;
        canceledAt: string | null;
        amountValue: string;
        amountCurrency: string;
        interval: string;
    } | null;
}

const LIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

type Translate = ReturnType<typeof useI18n>["t"];

function daysBetween(future: Date, now: Date): number {
    const ms = future.getTime() - now.getTime();
    if (ms <= 0) return 0;
    return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

function formatSeconds(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

function formatMoney(value: string, currency: string): string {
    const amount = Number.parseFloat(value);
    if (!Number.isFinite(amount)) return `${value} ${currency}`;
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
        }).format(amount);
    } catch {
        return `${value} ${currency}`;
    }
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

function trimAmount(amount: string): string {
    const parsed = Number.parseFloat(amount);
    return Number.isFinite(parsed) ? parsed.toString() : amount;
}

/**
 * Pick the single price to display out of a catalog side that may carry
 * an entry per currency, falling back to whichever currency IS configured
 * if the preferred one isn't. Stripe only ever charges one currency --
 * never join both together in copy.
 */
function pickPrice(
    catalog: PriceCatalogSide,
    preferred: "usd" | "eur",
): CatalogPrice | null {
    return (
        catalog[preferred] ??
        catalog[preferred === "usd" ? "eur" : "usd"] ??
        null
    );
}

function formatProPrice(
    catalog: PriceCatalogSide,
    interval: BillingInterval,
    preferredCurrency: "usd" | "eur",
    t: Translate,
): string {
    const suffix =
        interval === "year"
            ? t("billing.price.perYear")
            : t("billing.price.perMonth");
    const price = pickPrice(catalog, preferredCurrency);
    if (!price?.displayAmount) {
        return interval === "year"
            ? t("billing.price.annual")
            : t("billing.price.monthly");
    }
    const symbol = price.currency === "usd" ? "$" : "€";
    return `${symbol}${trimAmount(price.displayAmount)}${suffix}`;
}

/** Mirrored Stripe interval ("1 month", "1 year") to a display suffix. */
function subscriptionIntervalSuffix(interval: string, t: Translate): string {
    if (interval === "1 month") return t("billing.price.perMonth");
    if (interval === "1 year") return t("billing.price.perYear");
    return interval
        ? t("billing.subscription.everyInterval", { interval })
        : "";
}

function billingIntervalFromMirroredInterval(
    interval: string,
): BillingInterval {
    return interval === "1 year" ? "year" : "month";
}

export function BillingSection() {
    const { t } = useI18n();
    const confirm = useConfirm();
    const [state, setState] = useState<BillingState | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [waiver, setWaiver] = useState(false);
    const [buyingAsBusiness, setBuyingAsBusiness] = useState(false);
    const [businessName, setBusinessName] = useState("");
    const [businessVatId, setBusinessVatId] = useState("");
    const [interval, setInterval] = useState<BillingInterval>("month");
    const [submitting, setSubmitting] = useState(false);
    const [portalLoading, setPortalLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/billing/me");
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = (await res.json()) as BillingState;
            setState(data);
            setLoadError(null);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("billing.load.toastFailed");
            setLoadError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        void load();
    }, [load]);

    const startCheckout = useCallback(
        async (checkoutInterval: BillingInterval): Promise<void> => {
            const res = await fetch("/api/billing/checkout", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    withdrawalWaiver: true,
                    interval: checkoutInterval,
                    ...(buyingAsBusiness
                        ? {
                              business: {
                                  name: businessName.trim(),
                                  vatId: businessVatId.trim(),
                              },
                          }
                        : {}),
                }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.error ?? `HTTP ${res.status}`);
            }
            const body = (await res.json()) as {
                checkoutUrl?: string;
                reactivated?: boolean;
            };
            if (body.checkoutUrl) {
                if (posthog.__loaded) {
                    posthog.capture("checkout_started", {
                        interval: checkoutInterval,
                    });
                }
                window.location.href = body.checkoutUrl;
                return;
            }
            if (body.reactivated) {
                toast.success(t("billing.checkout.resumed"));
                await load();
                return;
            }
            throw new Error(t("billing.checkout.unexpected"));
        },
        [t, buyingAsBusiness, businessName, businessVatId, load],
    );

    const handleSubscribe = useCallback(
        async (checkoutInterval: BillingInterval) => {
            if (!waiver) {
                toast.error(t("billing.checkout.waiverRequired"));
                return;
            }
            if (
                buyingAsBusiness &&
                (!businessName.trim() || !businessVatId.trim())
            ) {
                toast.error(t("billing.checkout.businessRequired"));
                return;
            }
            setSubmitting(true);
            try {
                await startCheckout(checkoutInterval);
            } catch (err) {
                toast.error(
                    err instanceof Error
                        ? err.message
                        : t("billing.checkout.failed"),
                );
            } finally {
                setSubmitting(false);
            }
        },
        [
            t,
            waiver,
            buyingAsBusiness,
            businessName,
            businessVatId,
            startCheckout,
        ],
    );

    const handleResume = useCallback(async () => {
        setSubmitting(true);
        try {
            // Resuming clears a pending cancel on the existing subscription;
            // the interval is whatever that subscription already has.
            await startCheckout(
                billingIntervalFromMirroredInterval(
                    state?.subscription?.interval ?? "1 month",
                ),
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("billing.checkout.resumeFailed"),
            );
        } finally {
            setSubmitting(false);
        }
    }, [t, startCheckout, state?.subscription?.interval]);

    const handlePortal = useCallback(async () => {
        setPortalLoading(true);
        try {
            const res = await fetch("/api/billing/portal", {
                method: "POST",
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.error ?? `HTTP ${res.status}`);
            }
            const body = (await res.json()) as { url: string };
            window.location.href = body.url;
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("billing.checkout.portalFailed"),
            );
            setPortalLoading(false);
        }
    }, [t]);

    const handleDeleteNow = useCallback(() => {
        void confirm({
            title: t("billing.deleteNow.title"),
            description: t("billing.deleteNow.description"),
            confirmLabel: t("billing.deleteNow.confirm"),
            pendingLabel: t("recording.delete.deleting"),
            destructive: true,
            onConfirm: async () => {
                const res = await fetch("/api/billing/delete-now", {
                    method: "POST",
                });
                if (!res.ok) {
                    const body = await res.json().catch(() => ({}));
                    throw new Error(body.error ?? `HTTP ${res.status}`);
                }
                toast.success(t("billing.deleteNow.queued"));
                await load();
            },
        });
    }, [t, confirm, load]);

    const handleCancel = useCallback(
        (periodEnd: string | null) => {
            void confirm({
                title: t("billing.cancel.title"),
                description: periodEnd
                    ? t("billing.cancel.descriptionWithDate", {
                          date: formatDate(periodEnd),
                      })
                    : t("billing.cancel.descriptionNoDate"),
                confirmLabel: t("billing.subscription.cancel"),
                cancelLabel: t("billing.cancel.keep"),
                pendingLabel: t("billing.cancel.pending"),
                destructive: true,
                onConfirm: async () => {
                    const res = await fetch("/api/billing/cancel", {
                        method: "POST",
                    });
                    if (!res.ok) {
                        const body = await res.json().catch(() => ({}));
                        throw new Error(body.error ?? `HTTP ${res.status}`);
                    }
                    if (posthog.__loaded) {
                        posthog.capture("subscription_canceled");
                    }
                    toast.success(t("billing.cancel.success"));
                    await load();
                },
            });
        },
        [t, confirm, load],
    );

    if (loading) {
        return (
            <output
                className="flex flex-col gap-10"
                aria-busy="true"
                aria-label={t("billing.load.loading")}
            >
                <div className="h-15 w-72 animate-pulse rounded-[var(--radius-inner)] bg-surface" />
                <div className="squircle h-60 animate-pulse rounded-[var(--radius-card)] border border-hairline bg-surface" />
            </output>
        );
    }

    if (!state) {
        return (
            <SettingsCard
                description={loadError ?? t("billing.load.cardFailed")}
                action={
                    <Button
                        variant="quiet"
                        size="compact"
                        onClick={() => void load()}
                    >
                        {t("overview.tryAgain")}
                    </Button>
                }
            />
        );
    }

    if (!state.enabled) {
        return (
            <SettingsCard
                title={t("billing.disabled.title")}
                description={
                    <>
                        {t("billing.disabled.description")}{" "}
                        <code>BILLING_ENABLED=true</code>
                        {t("billing.disabled.and")}
                        <code> STRIPE_SECRET_KEY</code>.
                    </>
                }
            />
        );
    }

    const sub = state.subscription;
    const hasLiveSub = sub !== null && LIVE_STATUSES.has(sub.status);
    const cancelPending = hasLiveSub && sub.canceledAt !== null;
    const isTrial = state.plan === "hosted_pro" && !hasLiveSub;
    const isLapsed = state.plan === "hosted_free";

    let planName: string;
    let planNote: string | null = null;
    switch (state.plan) {
        case "self_host":
            planName = t("billing.plan.selfHosted");
            break;
        case "hosted_pro":
            if (isTrial) {
                planName = t("billing.plan.trial");
                planNote = state.planTransitionUntil
                    ? t("billing.plan.trialEndsOn", {
                          date: formatDate(state.planTransitionUntil),
                      })
                    : t("billing.plan.trialNote");
            } else {
                planName = t("billing.plan.pro");
            }
            break;
        case "hosted_free": {
            planName = t("billing.plan.free");
            const inTransition =
                state.planTransitionUntil !== null &&
                new Date(state.planTransitionUntil) > new Date();
            planNote =
                inTransition && state.planTransitionUntil
                    ? t("billing.plan.transitionNote", {
                          date: formatDate(state.planTransitionUntil),
                      })
                    : t("billing.plan.lapsedNote");
            break;
        }
    }

    let status: { label: string; tone: StatusTone };
    if (state.plan === "self_host") {
        status = { label: t("billing.plan.selfHosted"), tone: "idle" };
    } else if (isTrial) {
        status = { label: t("billing.plan.statusTrial"), tone: "working" };
    } else if (isLapsed) {
        status = { label: t("billing.plan.statusReadOnly"), tone: "idle" };
    } else if (sub?.status === "past_due") {
        status = { label: t("billing.plan.statusPastDue"), tone: "working" };
    } else if (cancelPending) {
        status = { label: t("billing.plan.statusCanceling"), tone: "working" };
    } else {
        status = { label: t("billing.plan.statusActive"), tone: "ready" };
    }

    const storageMax = state.entitlements.maxStorageBytes;
    const storageFraction =
        storageMax !== null && storageMax > 0
            ? state.usage.storageBytes / storageMax
            : null;
    const storageUsed = splitBytes(state.usage.storageBytes);
    const storageOf =
        storageMax === 0
            ? ""
            : storageMax !== null
              ? t("billing.usage.ofMax", { max: shortBytes(storageMax) })
              : t("billing.usage.ofUnlimited");
    const mynahTotal = state.entitlements.monthlyMynahSeconds;
    const mynahUsed = Math.max(
        0,
        mynahTotal - state.usage.monthlyMynahSecondsRemaining,
    );
    const mynahFraction = mynahTotal > 0 ? mynahUsed / mynahTotal : null;
    const mynahUsedHours = Math.floor(mynahUsed / 3600);
    const mynahUsedMinutes = Math.floor((mynahUsed % 3600) / 60);

    const monthlyCatalog =
        (state.pricing.monthly.foundingAvailability?.remaining ?? 0) > 0
            ? state.pricing.monthly.founding
            : state.pricing.monthly.standard;
    const monthlyAvailable =
        monthlyCatalog.usd !== null || monthlyCatalog.eur !== null;
    const annualAvailable =
        state.pricing.annual.usd !== null || state.pricing.annual.eur !== null;
    const showIntervalPicker = monthlyAvailable && annualAvailable;
    const effectiveInterval: BillingInterval =
        interval === "year" && annualAvailable
            ? "year"
            : monthlyAvailable
              ? "month"
              : annualAvailable
                ? "year"
                : "month";

    const preferredCurrency =
        (effectiveInterval === "year"
            ? state.resolvedCurrency?.annual
            : state.resolvedCurrency?.monthly) ?? "usd";
    const proPrice = formatProPrice(
        effectiveInterval === "year" ? state.pricing.annual : monthlyCatalog,
        effectiveInterval,
        preferredCurrency,
        t,
    );
    const foundingAvailability = state.pricing.monthly.foundingAvailability;
    const proPriceNote =
        effectiveInterval === "month" &&
        foundingAvailability &&
        foundingAvailability.remaining > 0
            ? foundingAvailability.remaining === 1
                ? t("billing.upgrade.foundingOne", {
                      count: foundingAvailability.remaining,
                  })
                : t("billing.upgrade.foundingOther", {
                      count: foundingAvailability.remaining,
                  })
            : isTrial
              ? t("billing.upgrade.trialNote")
              : t("billing.upgrade.stripeNote");

    const subscriptionLine =
        hasLiveSub && sub
            ? `${formatMoney(sub.amountValue, sub.amountCurrency)}${subscriptionIntervalSuffix(sub.interval, t)}${
                  cancelPending && sub.canceledAt
                      ? t("billing.subscription.endsOnDate", {
                            date: formatDate(sub.canceledAt),
                        })
                      : sub.nextPaymentAt
                        ? t("billing.subscription.renewsOnDate", {
                              date: formatDate(sub.nextPaymentAt),
                          })
                        : ""
              }`
            : null;

    const portalButton = (
        <Button
            variant="quiet"
            size="compact"
            onClick={handlePortal}
            disabled={portalLoading}
        >
            {portalLoading ? <Loader2 className="animate-spin" /> : <Receipt />}
            {t("billing.plan.portal")}
        </Button>
    );

    return (
        <div className="flex flex-col gap-10">
            {state.grace !== null && (
                <SettingsCard
                    title={
                        <span className="flex items-center gap-2">
                            <StatusDot tone="attention" />
                            {state.grace.path === "trial"
                                ? t("billing.grace.trialEnded")
                                : t("billing.grace.subscriptionEnded")}
                        </span>
                    }
                    description={t("billing.grace.description", {
                        date: formatDate(state.grace.deletionAt),
                        days: daysBetween(
                            new Date(state.grace.deletionAt),
                            new Date(),
                        ),
                    })}
                >
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="quiet"
                            size="compact"
                            onClick={() => {
                                window.location.hash = "export";
                            }}
                        >
                            <Download />
                            {t("billing.grace.export")}
                        </Button>
                        <Button
                            variant="destructive"
                            size="compact"
                            onClick={handleDeleteNow}
                            disabled={submitting}
                        >
                            {t("billing.grace.deleteNow")}
                        </Button>
                    </div>
                </SettingsCard>
            )}

            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-hairline pb-7">
                <div className="flex min-w-0 flex-col gap-1.5">
                    <h2 className="font-display text-plan-title font-semibold text-strong">
                        {planName}
                    </h2>
                    <p className="flex items-center gap-2 text-row leading-5 text-strong">
                        <StatusDot tone={status.tone} />
                        {status.label}
                        {state.foundingMember && (
                            <span className="text-subtle">
                                {t("billing.plan.foundingMember")}
                            </span>
                        )}
                    </p>
                    {subscriptionLine && (
                        <p className="text-row leading-5 text-subtle tabular-nums">
                            {subscriptionLine}
                        </p>
                    )}
                    {planNote && (
                        <p className="max-w-155 text-ui text-subtle">
                            {planNote}
                        </p>
                    )}
                    {hasLiveSub && sub?.status === "past_due" && (
                        <p className="max-w-155 text-ui text-strong">
                            {t("billing.plan.pastDue")}
                        </p>
                    )}
                </div>
                {hasLiveSub && portalButton}
            </div>

            <SettingsGroup title={t("billing.usage.title")}>
                <SettingsCard
                    tone="quiet"
                    className="gap-0 divide-y divide-hairline py-0"
                >
                    {mynahTotal > 0 && (
                        <UsageReadout
                            label={t("billing.usage.mynah")}
                            value={
                                <>
                                    {mynahUsedHours > 0 && (
                                        <>
                                            <DotNumber>
                                                {mynahUsedHours}
                                            </DotNumber>
                                            <span>h</span>
                                        </>
                                    )}
                                    <DotNumber>{mynahUsedMinutes}</DotNumber>
                                    <span>
                                        {t("billing.usage.mynahUsed", {
                                            total: formatSeconds(mynahTotal),
                                        })}
                                    </span>
                                </>
                            }
                            fraction={mynahFraction}
                            tone={
                                mynahFraction !== null && mynahFraction >= 0.9
                                    ? "warning"
                                    : "default"
                            }
                            meterLabel={t("billing.usage.ofUsed", {
                                used: formatSeconds(mynahUsed),
                                total: formatSeconds(mynahTotal),
                            })}
                            footer={[
                                t("billing.usage.leftThisCycle", {
                                    time: formatSeconds(
                                        state.usage
                                            .monthlyMynahSecondsRemaining,
                                    ),
                                }),
                                state.usage.monthlyMynahGrantResetAt
                                    ? t("billing.usage.resetsOn", {
                                          date: formatDate(
                                              state.usage
                                                  .monthlyMynahGrantResetAt,
                                          ),
                                      })
                                    : null,
                            ]
                                .filter(Boolean)
                                .join(" · ")}
                        />
                    )}
                    <UsageReadout
                        label={t("billing.usage.storage")}
                        value={
                            <>
                                <DotNumber>{storageUsed.value}</DotNumber>
                                <span>
                                    {storageUsed.unit}
                                    {storageOf} {t("billing.usage.used")}
                                </span>
                            </>
                        }
                        fraction={storageFraction}
                        tone={
                            storageFraction !== null && storageFraction >= 0.9
                                ? "warning"
                                : "default"
                        }
                        meterLabel={`${shortBytes(state.usage.storageBytes)}${storageOf} ${t("billing.usage.used")}`}
                        footer={
                            storageMax !== null && storageMax > 0
                                ? t("billing.usage.free", {
                                      amount: shortBytes(
                                          Math.max(
                                              0,
                                              storageMax -
                                                  state.usage.storageBytes,
                                          ),
                                      ),
                                  })
                                : null
                        }
                    />
                </SettingsCard>
            </SettingsGroup>

            {!hasLiveSub ? (
                <SettingsGroup
                    title={
                        isTrial
                            ? t("billing.upgrade.keepPro")
                            : isLapsed && state.everPaidAt
                              ? t("billing.upgrade.resubscribe")
                              : t("billing.upgrade.upgrade")
                    }
                >
                    <SettingsCard>
                        <div className="flex flex-col gap-5">
                            {showIntervalPicker && (
                                <FilterGroup
                                    aria-label={t(
                                        "billing.upgrade.intervalAria",
                                    )}
                                    value={effectiveInterval}
                                    onValueChange={setInterval}
                                    options={[
                                        {
                                            value: "month",
                                            label: t("billing.upgrade.monthly"),
                                        },
                                        {
                                            value: "year",
                                            label: t("billing.upgrade.annual"),
                                        },
                                    ]}
                                />
                            )}
                            <div className="flex flex-col gap-1">
                                <p className="font-display text-plan-title font-semibold text-strong tabular-nums">
                                    {proPrice}
                                </p>
                                <p className="text-ui text-subtle">
                                    {proPriceNote}
                                </p>
                            </div>
                            <ul className="ml-5 list-disc space-y-1 text-ui text-subtle">
                                <li>{t("billing.upgrade.featureStorage")}</li>
                                <li>{t("billing.upgrade.featureMynah")}</li>
                                <li>{t("billing.upgrade.featureDevices")}</li>
                            </ul>
                            <div className="squircle flex flex-col gap-3 rounded-[var(--radius-item)] bg-background p-4">
                                <div className="flex items-start gap-2">
                                    <input
                                        id="business-purchase"
                                        type="checkbox"
                                        checked={buyingAsBusiness}
                                        onChange={(event) =>
                                            setBuyingAsBusiness(
                                                event.target.checked,
                                            )
                                        }
                                        className="mt-0.5 size-4 rounded border-input accent-ink"
                                    />
                                    <Label
                                        htmlFor="business-purchase"
                                        className="text-ui"
                                    >
                                        {t("billing.upgrade.business")}
                                    </Label>
                                </div>
                                {buyingAsBusiness && (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="business-name">
                                                {t(
                                                    "billing.upgrade.businessName",
                                                )}
                                            </Label>
                                            <Input
                                                id="business-name"
                                                value={businessName}
                                                onChange={(event) =>
                                                    setBusinessName(
                                                        event.target.value,
                                                    )
                                                }
                                                autoComplete="organization"
                                                maxLength={200}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="business-vat-id">
                                                {t("billing.upgrade.vatId")}
                                            </Label>
                                            <Input
                                                id="business-vat-id"
                                                value={businessVatId}
                                                onChange={(event) =>
                                                    setBusinessVatId(
                                                        event.target.value,
                                                    )
                                                }
                                                autoComplete="off"
                                                placeholder="DE123456789"
                                                maxLength={32}
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground sm:col-span-2">
                                            {t("billing.upgrade.vatNote")}
                                        </p>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-start gap-2">
                                <input
                                    id="waiver"
                                    type="checkbox"
                                    checked={waiver}
                                    onChange={(e) =>
                                        setWaiver(e.target.checked)
                                    }
                                    className="mt-0.5 size-4 rounded border-input accent-ink"
                                />
                                <Label
                                    htmlFor="waiver"
                                    className="text-xs leading-snug text-muted-foreground"
                                >
                                    {t("billing.upgrade.waiver")}
                                </Label>
                            </div>
                            <div>
                                <Button
                                    variant="ink"
                                    size="compact"
                                    onClick={() =>
                                        handleSubscribe(effectiveInterval)
                                    }
                                    disabled={!waiver || submitting}
                                >
                                    {submitting ? (
                                        <Loader2 className="animate-spin" />
                                    ) : (
                                        <ExternalLink />
                                    )}
                                    {t("billing.upgrade.subscribe")}
                                </Button>
                            </div>
                        </div>
                    </SettingsCard>
                </SettingsGroup>
            ) : (
                <SettingsGroup title={t("billing.subscription.title")}>
                    <SettingsRows>
                        {cancelPending && sub?.canceledAt ? (
                            <SettingsRow
                                label={t("billing.subscription.endingSoon")}
                                description={t(
                                    "billing.subscription.endingSoonDescription",
                                    { date: formatDate(sub.canceledAt) },
                                )}
                                control={
                                    <Button
                                        variant="ink"
                                        size="compact"
                                        onClick={handleResume}
                                        disabled={submitting}
                                    >
                                        {submitting && (
                                            <Loader2 className="animate-spin" />
                                        )}
                                        {t("billing.subscription.resume")}
                                    </Button>
                                }
                            />
                        ) : (
                            <SettingsRow
                                label={t("billing.subscription.cancel")}
                                description={t(
                                    "billing.subscription.cancelDescription",
                                )}
                                control={
                                    <Button
                                        variant="quiet"
                                        size="compact"
                                        onClick={() =>
                                            handleCancel(
                                                sub?.nextPaymentAt ?? null,
                                            )
                                        }
                                    >
                                        {t("billing.subscription.cancel")}
                                    </Button>
                                }
                            />
                        )}
                    </SettingsRows>
                </SettingsGroup>
            )}

            <SettingsGroup title={t("billing.deleteAccount.title")}>
                <SettingsRows>
                    <SettingsRow
                        label={t("billing.deleteAccount.label")}
                        description={t("billing.deleteAccount.description")}
                        control={
                            <Button
                                variant="destructive"
                                size="compact"
                                onClick={handleDeleteNow}
                                disabled={submitting}
                            >
                                {t("billing.deleteAccount.title")}
                            </Button>
                        }
                    />
                </SettingsRows>
            </SettingsGroup>
        </div>
    );
}
