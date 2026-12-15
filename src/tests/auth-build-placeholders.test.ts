import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    isBuild: true,
    env: {
        IS_HOSTED: false,
        DISABLE_REGISTRATION: false,
        BILLING_ENABLED: false,
        BILLING_TRIAL_DAYS: 14,
        BETTER_AUTH_SECRET: undefined as string | undefined,
        APP_URL: undefined as string | undefined,
    },
    betterAuth: vi.fn((options: unknown) => ({ options })),
}));

vi.mock("better-auth", () => ({ betterAuth: state.betterAuth }));
vi.mock("better-auth/adapters/drizzle", () => ({
    drizzleAdapter: vi.fn(() => ({})),
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/db/schema", () => ({ users: {} }));
vi.mock("@/lib/env", () => ({ env: state.env }));
// Getter so every re-import of `@/lib/auth` reads the flag the test just set.
vi.mock("@/lib/utils", () => ({
    get isBuild() {
        return state.isBuild;
    },
}));
vi.mock("@/lib/hosted/billing/cycle-close", () => ({
    closeCycleForUser: vi.fn(),
}));
vi.mock("@/lib/notifications/email", () => ({
    sendEmailChangeConfirm: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    sendVerifyEmail: vi.fn(),
}));
vi.mock("@/lib/smtp", () => ({ isSmtpConfigured: () => false }));

interface BetterAuthOptions {
    secret?: string;
    baseURL?: string;
}

/** Better Auth's own checks on a configured secret: length and estimated entropy. */
function estimateEntropy(secret: string): number {
    const unique = new Set(secret).size;
    return unique === 0 ? 0 : Math.log2(unique) * secret.length;
}

async function loadAuthOptions(): Promise<BetterAuthOptions> {
    vi.resetModules();
    await import("@/lib/auth");
    expect(state.betterAuth).toHaveBeenCalledTimes(1);
    return state.betterAuth.mock.calls[0][0] as BetterAuthOptions;
}

beforeEach(() => {
    vi.clearAllMocks();
    state.env.BETTER_AUTH_SECRET = undefined;
    state.env.APP_URL = undefined;
});

describe("Better Auth instance config during `next build`", () => {
    it("substitutes inert placeholders when the build has no BETTER_AUTH_SECRET / APP_URL", async () => {
        state.isBuild = true;

        const options = await loadAuthOptions();

        expect(options.secret).toMatch(
            /^riffado-build-phase-only-placeholder-/,
        );
        expect(options.baseURL).toBe("http://build-phase-placeholder.invalid");
        // Long and varied enough for Better Auth's own warnings not to fire.
        expect(options.secret?.length ?? 0).toBeGreaterThanOrEqual(32);
        expect(estimateEntropy(options.secret ?? "")).toBeGreaterThanOrEqual(
            120,
        );
    });

    it("passes the real values through when the build environment provides them", async () => {
        state.isBuild = true;
        state.env.BETTER_AUTH_SECRET = "a".repeat(48);
        state.env.APP_URL = "https://riffado.example";

        const options = await loadAuthOptions();

        expect(options.secret).toBe("a".repeat(48));
        expect(options.baseURL).toBe("https://riffado.example");
    });

    it("never invents placeholders outside the build phase", async () => {
        state.isBuild = false;

        const options = await loadAuthOptions();

        expect(options.secret).toBeUndefined();
        expect(options.baseURL).toBeUndefined();
    });
});
