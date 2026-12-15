/**
 * @vitest-environment jsdom
 *
 * Spanish UI locale: the ES dictionary mirrors every EN key, the recording
 * action menu and the transcript prompt render in Spanish inside an
 * `I18nProvider`, and the plain helpers (dates, language and source labels)
 * follow the locale they are given.
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import {
    formatRecordedAt,
    languageName,
    transcriptOriginLabel,
    transcriptSourceLabel,
} from "@/components/recording/format";
import {
    type RecordingActionHandlers,
    RecordingActionsContent,
    type RecordingActionsState,
} from "@/components/recording/recording-actions";
import { RecordingTranscriptTab } from "@/components/recording/recording-transcript";
import type { RecordingTranscript } from "@/components/recording/types";
import {
    DropdownMenu,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MESSAGES, translateMessage } from "@/lib/i18n/messages";
import { translationLanguageLabel } from "@/lib/transcription/browser-translator";

const PROMPTS = [{ id: "general", name: "General Summary", isPreset: true }];

function state(overrides: Partial<RecordingActionsState> = {}) {
    return {
        recordingId: "rec-1",
        hasTranscript: true,
        hasSummary: true,
        transcribing: null,
        browserAvailable: true,
        isSummarizing: false,
        summaryPrompts: PROMPTS,
        currentPromptId: "general",
        ...overrides,
    } satisfies RecordingActionsState;
}

function handlers(): RecordingActionHandlers {
    return {
        onRename: vi.fn(),
        onTranscribe: vi.fn(),
        onTranscribeInBrowser: vi.fn(),
        onSummarize: vi.fn(),
        onDeleteSummary: vi.fn(),
        onDelete: vi.fn(),
    };
}

function renderDropdown(s: RecordingActionsState) {
    render(
        <I18nProvider initialLocale="es">
            <DropdownMenu defaultOpen>
                <DropdownMenuTrigger>Más acciones</DropdownMenuTrigger>
                <RecordingActionsContent
                    flavour="dropdown"
                    {...s}
                    {...handlers()}
                />
            </DropdownMenu>
        </I18nProvider>,
    );
    return Array.from(screen.getByRole("menu").children).map((el) =>
        el.getAttribute("role") === "separator"
            ? "|"
            : (el.textContent ?? "").trim(),
    );
}

beforeEach(() => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("Spanish UI locale", () => {
    it("mirrors every English key with a non-empty Spanish string", () => {
        expect(Object.keys(MESSAGES.es).sort()).toEqual(
            Object.keys(MESSAGES.en).sort(),
        );
        for (const value of Object.values(MESSAGES.es)) {
            expect(value.trim().length).toBeGreaterThan(0);
        }
    });

    it("substitutes placeholders in Spanish messages", () => {
        expect(
            translateMessage("es", "recording.title.tooLong", { max: 255 }),
        ).toBe("El nombre debe tener 255 caracteres o menos");
        expect(
            translateMessage("es", "transcript.wordCount", { count: 12 }),
        ).toBe("12 palabras");
    });

    it("renders the recording action menu in Spanish", () => {
        const outline = renderDropdown(state());
        expect(outline).toEqual([
            "Renombrar",
            "Descargar audio",
            "|",
            "Transcribir de nuevo",
            "Transcribir en el navegador",
            "|",
            "Regenerar resumen",
            "Eliminar resumen",
            "|",
            "Eliminar grabación",
        ]);
    });

    it("renders the transcript prompt in Spanish without a provider", () => {
        render(
            <I18nProvider initialLocale="es">
                <RecordingTranscriptTab
                    transcripts={[]}
                    active={undefined}
                    onSelectSource={() => {}}
                    isTranscribing={false}
                    browserPhase="idle"
                    browserBusy={false}
                    providerState="missing"
                    onTranscribe={() => {}}
                    onTranscribeInBrowser={() => {}}
                />
            </I18nProvider>,
        );
        expect(screen.getByText("Aún sin transcribir")).not.toBeNull();
        expect(
            screen.getByRole("button", { name: "Transcribir en el navegador" }),
        ).not.toBeNull();
        expect(
            screen.getByRole("link", { name: "Añadir un proveedor" }),
        ).not.toBeNull();
    });

    it("follows the locale in dates and labels", () => {
        // isToday / isYesterday compare against the real clock, so those two
        // branches need the actual current day; the rest use fixed dates.
        const today = new Date();
        today.setHours(9, 12, 0, 0);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(18, 40, 0, 0);
        const nov3 = new Date(2026, 10, 3, 9, 12);
        expect(formatRecordedAt(today, new Date(), "es")).toMatch(
            /^Hoy, \d{2}:\d{2}$/,
        );
        expect(formatRecordedAt(yesterday, new Date(), "es")).toMatch(
            /^Ayer, \d{2}:\d{2}$/,
        );
        expect(formatRecordedAt(nov3, new Date(2026, 10, 6, 12, 0), "es")).toBe(
            "Martes, 09:12",
        );
        expect(
            formatRecordedAt(new Date(2020, 0, 15, 9, 12), new Date(), "es"),
        ).toBe("15 ene, 2020, 09:12");
        expect(formatRecordedAt(nov3, new Date(2026, 10, 6, 12, 0))).toBe(
            "Tuesday, 09:12",
        );

        expect(languageName("en", "es")).toBe("Inglés");
        expect(languageName("en")).toBe("English");
        expect(transcriptSourceLabel("mixed", "es")).toBe("Editada");
        expect(transcriptSourceLabel("plaud")).toBe("Plaud");
        expect(
            transcriptOriginLabel(
                { text: "hola", source: "plaud" } as RecordingTranscript,
                "es",
            ),
        ).toBe("Importada de Plaud");
        expect(translationLanguageLabel("en", "es")).toBe("Inglés");
        expect(translationLanguageLabel("en")).toBe("English");
    });
});
