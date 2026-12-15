"use client";

import {
    createContext,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    DEFAULT_UI_LOCALE,
    type MessageKey,
    normalizeUiLocale,
    translateMessage,
    UI_LOCALE_STORAGE_KEY,
    type UiLocale,
} from "@/lib/i18n/messages";

interface I18nContextValue {
    locale: UiLocale;
    /** Updates the active UI language immediately and persists it to localStorage + user settings. */
    setLocale: (next: UiLocale, opts?: { persistToServer?: boolean }) => void;
    /** Syncs server-loaded `userSettings.uiLocale` into the provider without triggering a PUT back. */
    hydrateLocale: (serverLocale: UiLocale) => void;
    t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

const FALLBACK_CONTEXT: I18nContextValue = {
    locale: DEFAULT_UI_LOCALE,
    setLocale: () => {},
    hydrateLocale: () => {},
    t: (key, params) => translateMessage(DEFAULT_UI_LOCALE, key, params),
};

const I18nContext = createContext<I18nContextValue>(FALLBACK_CONTEXT);

/**
 * Provides active UI locale (`en` | `es`) and `t()` translation helper across
 * the app. Defaults to `"en"` on SSR so static pages stay static, then hydrates
 * from `localStorage` or the signed-in user's `userSettings.uiLocale`.
 */
export function I18nProvider({
    children,
    initialLocale = DEFAULT_UI_LOCALE,
}: {
    children: ReactNode;
    initialLocale?: UiLocale;
}) {
    const [locale, setLocaleState] = useState<UiLocale>(initialLocale);

    useEffect(() => {
        try {
            const stored = normalizeUiLocale(
                window.localStorage.getItem(UI_LOCALE_STORAGE_KEY),
            );
            if (stored) {
                setLocaleState(stored);
                document.documentElement.lang = stored;
            }
        } catch {
            // Storage may be unavailable in restricted contexts.
        }
    }, []);

    useEffect(() => {
        if (typeof document !== "undefined") {
            document.documentElement.lang = locale;
        }
    }, [locale]);

    const hydrateLocale = useCallback((serverLocale: UiLocale) => {
        setLocaleState(serverLocale);
        try {
            window.localStorage.setItem(UI_LOCALE_STORAGE_KEY, serverLocale);
        } catch {
            // Ignore storage write errors.
        }
    }, []);

    const setLocale = useCallback(
        (next: UiLocale, opts?: { persistToServer?: boolean }) => {
            setLocaleState(next);
            try {
                window.localStorage.setItem(UI_LOCALE_STORAGE_KEY, next);
            } catch {
                // Ignore storage write errors.
            }
            if (opts?.persistToServer !== false) {
                void fetch("/api/settings/user", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ uiLocale: next }),
                }).catch(() => {});
            }
        },
        [],
    );

    const t = useCallback(
        (key: MessageKey, params?: Record<string, string | number>) =>
            translateMessage(locale, key, params),
        [locale],
    );

    const value = useMemo(
        () => ({ locale, setLocale, hydrateLocale, t }),
        [locale, setLocale, hydrateLocale, t],
    );

    return (
        <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
    );
}

/** Read active UI locale (`en` | `es`), `setLocale`, and `t()` translation helper. */
export function useI18n(): I18nContextValue {
    return useContext(I18nContext);
}
