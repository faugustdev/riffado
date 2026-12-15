"use client";

import {
    AlertTriangle,
    Bookmark,
    Camera,
    ImagePlus,
    Loader2,
    Mic,
    MonitorSpeaker,
    Pause,
    Play,
    Square,
    Trash2,
    Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api-errors";
import {
    type BrowserOcrProgress,
    captureVideoFrameToCanvas,
    extractSlideTextInBrowser,
} from "@/lib/ocr/browser-ocr";
import type {
    RecordingHighlight,
    RecordingSlideCapture,
} from "@/lib/ocr/live-context";
import { toast } from "@/lib/toast";
import { formatSegmentTimestamp } from "@/lib/transcription/segments";
import { cn } from "@/lib/utils";

type AudioSourceMode = "mic" | "tab-and-mic";
type RecorderStatus = "idle" | "recording" | "paused" | "stopped" | "uploading";

interface AudioDeviceOption {
    deviceId: string;
    label: string;
}

interface WebRecorderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUploaded: (recordingId?: string) => void;
}

const BAR_COUNT = 48;
const BAR_SAMPLE_INTERVAL_MS = 65;
const SILENCE_RMS_THRESHOLD = 0.004;
const SILENCE_WARNING_SECONDS = 4;

function defaultRecordingTitle(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `Recording ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}-${pad(now.getMinutes())}`;
}

function formatByteSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function pickRecorderMimeType(): { mimeType: string; extension: string } {
    if (typeof MediaRecorder === "undefined") {
        return { mimeType: "audio/webm", extension: ".webm" };
    }
    const candidates = [
        { mimeType: "audio/webm;codecs=opus", extension: ".webm" },
        { mimeType: "audio/webm", extension: ".webm" },
        { mimeType: "audio/mp4", extension: ".m4a" },
        { mimeType: "audio/ogg;codecs=opus", extension: ".ogg" },
    ];
    for (const candidate of candidates) {
        if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
            return candidate;
        }
    }
    return { mimeType: "", extension: ".webm" };
}

function ocrProgressLabel(
    progress: BrowserOcrProgress,
    t: ReturnType<typeof useI18n>["t"],
): string {
    if (progress.status === "loading-model") {
        return typeof progress.progress === "number" && progress.progress > 0
            ? t("dashboard.recorder.loadingOcrPct", {
                  pct: progress.progress,
              })
            : t("dashboard.recorder.loadingOcrModel");
    }
    return t("dashboard.recorder.readingSlide");
}

function computeAnalyserRms(analyser: AnalyserNode): number {
    if (typeof analyser.getFloatTimeDomainData === "function") {
        const floatData = new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(floatData);
        let sumSq = 0;
        for (let i = 0; i < floatData.length; i++) {
            sumSq += floatData[i] * floatData[i];
        }
        return Math.sqrt(sumSq / floatData.length);
    }
    const byteData = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(byteData);
    let sumSq = 0;
    for (let i = 0; i < byteData.length; i++) {
        const centered = (byteData[i] - 128) / 128;
        sumSq += centered * centered;
    }
    return Math.sqrt(sumSq / byteData.length);
}

function drawLevelBars(
    canvas: HTMLCanvasElement,
    bars: number[],
    isActive: boolean,
) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    const gap = 4;
    const barWidth = Math.max(
        3,
        Math.floor((width - gap * (BAR_COUNT - 1)) / BAR_COUNT),
    );
    const totalWidth = barWidth * BAR_COUNT + gap * (BAR_COUNT - 1);
    const startX = Math.floor((width - totalWidth) / 2);
    const midY = height / 2;
    const maxBarHeight = height - 8;

    for (let i = 0; i < BAR_COUNT; i++) {
        const level = bars[i] ?? 0;
        const barHeight = Math.max(4, Math.round(level * maxBarHeight));
        const x = startX + i * (barWidth + gap);
        const y = Math.round(midY - barHeight / 2);
        const radius = Math.min(barWidth / 2, barHeight / 2);

        if (!isActive || level < 0.04) {
            ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
        } else if (level > 0.82) {
            ctx.fillStyle = "#ef4444";
        } else if (level > 0.45) {
            ctx.fillStyle = "#f97316";
        } else {
            ctx.fillStyle = "rgba(249, 115, 22, 0.78)";
        }

        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
            ctx.roundRect(x, y, barWidth, barHeight, radius);
        } else {
            ctx.rect(x, y, barWidth, barHeight);
        }
        ctx.fill();
    }
}

/**
 * Direct browser audio recorder (`MediaRecorder`) supporting microphone or
 * meeting-tab + microphone mixing, live scrolling level bars, in-modal audio
 * preview before saving, timestamped highlights, and local PP-OCRv6 slide OCR.
 */
export function WebRecorderDialog({
    open,
    onOpenChange,
    onUploaded,
}: WebRecorderDialogProps) {
    const { t } = useI18n();
    const [sourceMode, setSourceMode] = useState<AudioSourceMode>("mic");
    const [audioDevices, setAudioDevices] = useState<AudioDeviceOption[]>([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
    const [activeMicLabel, setActiveMicLabel] = useState<string | null>(null);

    const [status, setStatus] = useState<RecorderStatus>("idle");
    const [title, setTitle] = useState(defaultRecordingTitle);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [recordedExt, setRecordedExt] = useState(".webm");
    const [liveLevel, setLiveLevel] = useState(0);
    const [noSignalWarning, setNoSignalWarning] = useState(false);
    const [capturedSignal, setCapturedSignal] = useState(false);

    const [highlights, setHighlights] = useState<RecordingHighlight[]>([]);
    const [highlightDraft, setHighlightDraft] = useState("");
    const [slides, setSlides] = useState<RecordingSlideCapture[]>([]);
    const [ocrProgress, setOcrProgress] = useState<BrowserOcrProgress | null>(
        null,
    );

    const recorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const streamsRef = useRef<MediaStream[]>([]);
    const displayStreamRef = useRef<MediaStream | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const barsRef = useRef<number[]>(Array(BAR_COUNT).fill(0));
    const peakSignalRef = useRef(0);
    const silentSecondsRef = useRef(0);
    const rafRef = useRef<number | null>(null);
    const timerRef = useRef<number | null>(null);
    const previewUrlRef = useRef<string | null>(null);
    const slideInputRef = useRef<HTMLInputElement | null>(null);

    const refreshAudioDevices = useCallback(async () => {
        if (
            typeof navigator === "undefined" ||
            !navigator.mediaDevices?.enumerateDevices
        ) {
            return;
        }
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const inputs = devices
                .filter((d) => d.kind === "audioinput")
                .map((d, idx) => ({
                    deviceId: d.deviceId,
                    label:
                        d.label.trim() ||
                        t("dashboard.recorder.microphoneN", { n: idx + 1 }),
                }));
            setAudioDevices(inputs);
        } catch {
            // Device enumeration is best-effort before mic permission is granted.
        }
    }, [t]);

    useEffect(() => {
        if (!open) return;
        void refreshAudioDevices();
        const mediaDevices = navigator.mediaDevices;
        if (!mediaDevices?.addEventListener) return;
        const handler = () => void refreshAudioDevices();
        mediaDevices.addEventListener("devicechange", handler);
        return () => mediaDevices.removeEventListener("devicechange", handler);
    }, [open, refreshAudioDevices]);

    const revokePreviewUrl = useCallback(() => {
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = null;
        }
        setPreviewUrl(null);
    }, []);

    const stopMediaResources = useCallback(() => {
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
        for (const stream of streamsRef.current) {
            for (const track of stream.getTracks()) {
                track.stop();
            }
        }
        streamsRef.current = [];
        displayStreamRef.current = null;
        analyserRef.current = null;
        if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
            void audioCtxRef.current.close();
        }
        audioCtxRef.current = null;
    }, []);

    const resetSession = useCallback(() => {
        if (recorderRef.current && recorderRef.current.state !== "inactive") {
            recorderRef.current.onstop = null;
            recorderRef.current.stop();
        }
        recorderRef.current = null;
        stopMediaResources();
        revokePreviewUrl();
        chunksRef.current = [];
        barsRef.current = Array(BAR_COUNT).fill(0);
        peakSignalRef.current = 0;
        silentSecondsRef.current = 0;
        if (canvasRef.current) {
            drawLevelBars(canvasRef.current, barsRef.current, false);
        }
        setStatus("idle");
        setTitle(defaultRecordingTitle());
        setElapsedSeconds(0);
        setRecordedBlob(null);
        setActiveMicLabel(null);
        setLiveLevel(0);
        setNoSignalWarning(false);
        setCapturedSignal(false);
        setHighlights([]);
        setHighlightDraft("");
        setSlides([]);
        setOcrProgress(null);
    }, [revokePreviewUrl, stopMediaResources]);

    useEffect(() => {
        if (!open) {
            resetSession();
        }
    }, [open, resetSession]);

    useEffect(() => {
        return () => {
            stopMediaResources();
            if (previewUrlRef.current) {
                URL.revokeObjectURL(previewUrlRef.current);
                previewUrlRef.current = null;
            }
        };
    }, [stopMediaResources]);

    useEffect(() => {
        if (open && canvasRef.current && status === "idle") {
            drawLevelBars(canvasRef.current, barsRef.current, false);
        }
    }, [open, status]);

    const startLevelMeterLoop = useCallback(() => {
        let lastSampleAt = 0;
        let windowPeakRms = 0;

        const draw = (now: number) => {
            const canvas = canvasRef.current;
            const analyser = analyserRef.current;
            if (!canvas || !analyser) return;

            const recordingNow = recorderRef.current?.state === "recording";
            const rms = recordingNow ? computeAnalyserRms(analyser) : 0;
            if (rms > windowPeakRms) windowPeakRms = rms;
            if (rms > peakSignalRef.current) peakSignalRef.current = rms;

            if (now - lastSampleAt >= BAR_SAMPLE_INTERVAL_MS) {
                lastSampleAt = now;
                const normalized =
                    windowPeakRms <= SILENCE_RMS_THRESHOLD / 2
                        ? 0
                        : Math.min(1, (windowPeakRms * 6.5) ** 0.68);
                windowPeakRms = 0;

                if (recordingNow) {
                    barsRef.current = [...barsRef.current.slice(1), normalized];
                    setLiveLevel(normalized);
                    if (normalized > 0.04) {
                        silentSecondsRef.current = 0;
                        setNoSignalWarning(false);
                        setCapturedSignal(true);
                    }
                } else {
                    setLiveLevel(0);
                }
                drawLevelBars(canvas, barsRef.current, recordingNow);
            }

            rafRef.current = requestAnimationFrame(draw);
        };

        rafRef.current = requestAnimationFrame(draw);
    }, []);

    const startRecording = async () => {
        if (typeof navigator === "undefined" || !navigator.mediaDevices) {
            toast.error(t("dashboard.recorder.needsHttps"));
            return;
        }
        if (typeof MediaRecorder === "undefined") {
            toast.error(t("dashboard.recorder.noMediaRecorder"));
            return;
        }

        revokePreviewUrl();
        setRecordedBlob(null);
        setNoSignalWarning(false);
        setCapturedSignal(false);
        peakSignalRef.current = 0;
        silentSecondsRef.current = 0;
        barsRef.current = Array(BAR_COUNT).fill(0);

        // Create AudioContext synchronously during the click gesture so Chromium
        // browsers do not suspend the graph after async permission prompts.
        const audioCtx = new AudioContext();
        audioCtxRef.current = audioCtx;

        try {
            const audioConstraints: MediaTrackConstraints = {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                ...(selectedDeviceId
                    ? { deviceId: { exact: selectedDeviceId } }
                    : {}),
            };
            const micStream = await navigator.mediaDevices.getUserMedia({
                audio: audioConstraints,
            });
            const acquired: MediaStream[] = [micStream];
            const micTrack = micStream.getAudioTracks()[0];
            setActiveMicLabel(
                micTrack?.label || t("dashboard.recorder.defaultMicrophone"),
            );
            void refreshAudioDevices();

            if (audioCtx.state === "suspended") {
                await audioCtx.resume();
            }

            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 1024;
            analyser.smoothingTimeConstant = 0.5;
            analyserRef.current = analyser;

            const micSource = audioCtx.createMediaStreamSource(micStream);
            micSource.connect(analyser);

            let streamToRecord: MediaStream = micStream;

            if (sourceMode === "tab-and-mic") {
                const displayStream =
                    await navigator.mediaDevices.getDisplayMedia({
                        audio: true,
                        video: true,
                    });
                acquired.push(displayStream);
                displayStreamRef.current = displayStream;

                const dest = audioCtx.createMediaStreamDestination();
                micSource.connect(dest);

                if (displayStream.getAudioTracks().length > 0) {
                    const tabSource =
                        audioCtx.createMediaStreamSource(displayStream);
                    tabSource.connect(dest);
                    tabSource.connect(analyser);
                } else {
                    toast.warning(t("dashboard.recorder.tabNoAudio"));
                }

                // Keep Chromium's Web Audio pull graph clocked while mixing into dest.
                const silentSink = audioCtx.createGain();
                silentSink.gain.value = 0;
                analyser.connect(silentSink);
                silentSink.connect(audioCtx.destination);

                streamToRecord = dest.stream;
            }

            streamsRef.current = acquired;
            const { mimeType, extension } = pickRecorderMimeType();
            setRecordedExt(extension);

            const recorder = mimeType
                ? new MediaRecorder(streamToRecord, { mimeType })
                : new MediaRecorder(streamToRecord);
            chunksRef.current = [];

            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) {
                    chunksRef.current.push(ev.data);
                }
            };
            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, {
                    type: mimeType || "audio/webm",
                });
                setRecordedBlob(blob);
                if (
                    blob.size > 0 &&
                    typeof URL.createObjectURL === "function"
                ) {
                    const nextUrl = URL.createObjectURL(blob);
                    previewUrlRef.current = nextUrl;
                    setPreviewUrl(nextUrl);
                }
                setCapturedSignal(
                    peakSignalRef.current > SILENCE_RMS_THRESHOLD,
                );
                stopMediaResources();
                setLiveLevel(0);
                setStatus("stopped");
            };

            recorder.start(500);
            recorderRef.current = recorder;
            setElapsedSeconds(0);
            setStatus("recording");
            startLevelMeterLoop();

            timerRef.current = window.setInterval(() => {
                if (recorderRef.current?.state === "recording") {
                    setElapsedSeconds((s) => s + 1);
                    if (peakSignalRef.current <= SILENCE_RMS_THRESHOLD) {
                        silentSecondsRef.current += 1;
                        if (
                            silentSecondsRef.current >= SILENCE_WARNING_SECONDS
                        ) {
                            setNoSignalWarning(true);
                        }
                    }
                }
            }, 1000);
        } catch (err) {
            stopMediaResources();
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("dashboard.recorder.startFailed"),
            );
        }
    };

    const togglePause = () => {
        const rec = recorderRef.current;
        if (!rec) return;
        if (rec.state === "recording") {
            rec.pause();
            setStatus("paused");
        } else if (rec.state === "paused") {
            if (audioCtxRef.current?.state === "suspended") {
                void audioCtxRef.current.resume();
            }
            rec.resume();
            setStatus("recording");
        }
    };

    const stopRecording = () => {
        const rec = recorderRef.current;
        if (rec && rec.state !== "inactive") {
            if (typeof rec.requestData === "function") {
                try {
                    rec.requestData();
                } catch {
                    // Some browsers disallow requestData right before stop.
                }
            }
            rec.stop();
        }
    };

    const addHighlight = () => {
        const text = highlightDraft.trim();
        if (!text) return;
        setHighlights((prev) => [
            ...prev,
            {
                id: `h-${Date.now()}`,
                timestampSeconds: elapsedSeconds,
                text,
                createdAt: new Date().toISOString(),
            },
        ]);
        setHighlightDraft("");
    };

    const runOcrOnImage = useCallback(
        async (
            image: Blob | File | HTMLCanvasElement,
            label: string,
            timestamp: number,
        ) => {
            if (ocrProgress) return;
            setOcrProgress({ status: "loading-model", progress: 0 });
            try {
                const result = await extractSlideTextInBrowser(image, {
                    size: "small",
                    onProgress: (info) => setOcrProgress(info),
                });
                if (!result.text.trim()) {
                    toast.warning(t("dashboard.recorder.noReadableText"));
                    return;
                }
                setSlides((prev) => [
                    ...prev,
                    {
                        id: `s-${Date.now()}`,
                        timestampSeconds: timestamp,
                        label,
                        ocrText: result.text.trim(),
                        confidence: result.confidence,
                        createdAt: new Date().toISOString(),
                    },
                ]);
                toast.success(
                    t("dashboard.recorder.slideTextExtracted", {
                        count: result.lineCount,
                    }),
                );
            } catch (err) {
                toast.error(
                    err instanceof Error
                        ? err.message
                        : t("dashboard.recorder.ocrFailed"),
                );
            } finally {
                setOcrProgress(null);
            }
        },
        [ocrProgress, t],
    );

    const handleSnapSharedTab = async () => {
        const display = displayStreamRef.current;
        if (!display) return;
        try {
            const canvas = await captureVideoFrameToCanvas(display);
            await runOcrOnImage(
                canvas,
                `Slide ${slides.length + 1}`,
                elapsedSeconds,
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("dashboard.recorder.captureFailed"),
            );
        }
    };

    const handleSlideFileSelected = async (file: File | null | undefined) => {
        if (!file) return;
        const label =
            file.name.replace(/\.[^.]+$/, "").trim() ||
            `Slide ${slides.length + 1}`;
        await runOcrOnImage(file, label, elapsedSeconds);
    };

    const handlePasteImage = (event: React.ClipboardEvent) => {
        const items = event.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (file) {
                    event.preventDefault();
                    void runOcrOnImage(
                        file,
                        `Pasted slide ${slides.length + 1}`,
                        elapsedSeconds,
                    );
                }
                break;
            }
        }
    };

    const handleUploadRecording = async () => {
        if (
            !recordedBlob ||
            recordedBlob.size === 0 ||
            status === "uploading"
        ) {
            return;
        }
        setStatus("uploading");
        try {
            const cleanTitle = title.trim() || defaultRecordingTitle();
            const file = new File(
                [recordedBlob],
                `${cleanTitle}${recordedExt}`,
                { type: recordedBlob.type || "audio/webm" },
            );

            const formData = new FormData();
            formData.append("file", file);
            formData.append(
                "durationMs",
                String(Math.max(1000, elapsedSeconds * 1000)),
            );
            if (highlights.length > 0 || slides.length > 0) {
                formData.append(
                    "liveContext",
                    JSON.stringify({ highlights, slides }),
                );
            }

            const response = await fetch("/api/recordings/upload", {
                method: "POST",
                body: formData,
            });
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("dashboard.recorder.uploadRejected"),
                    ),
                );
            }
            const data = (await response.json()) as { id?: string };
            toast.success(t("dashboard.recorder.savedToRiffado"));
            onUploaded(data.id);
            onOpenChange(false);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("dashboard.recorder.uploadFailed"),
            );
            setStatus("stopped");
        }
    };

    const isRecordingActive = status === "recording" || status === "paused";
    const canSnapTab =
        isRecordingActive &&
        Boolean(displayStreamRef.current?.getVideoTracks().length);
    const hasEmptyBlob =
        status === "stopped" && (!recordedBlob || recordedBlob.size === 0);

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && isRecordingActive) {
                    toast.warning(t("dashboard.recorder.stopBeforeClosing"));
                    return;
                }
                onOpenChange(next);
            }}
        >
            <DialogContent
                onPaste={handlePasteImage}
                className="squircle max-h-[88vh] overflow-y-auto sm:max-w-xl"
            >
                <DialogHeader>
                    <DialogTitle>{t("recorder.title")}</DialogTitle>
                    <DialogDescription>
                        {t("recorder.description")}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 pt-1">
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="web-recorder-title"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            {t("recorder.fieldTitle")}
                        </label>
                        <input
                            id="web-recorder-title"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            disabled={status === "uploading"}
                            className="h-9 rounded-[var(--radius-control)] border border-input bg-background px-3 text-small text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        />
                    </div>

                    {status === "idle" ? (
                        <div className="flex flex-col gap-2.5">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSourceMode("mic")}
                                    className={cn(
                                        "squircle flex items-center gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left text-small transition-colors",
                                        sourceMode === "mic"
                                            ? "border-strong/30 bg-surface text-strong"
                                            : "border-border text-subtle hover:text-strong",
                                    )}
                                >
                                    <Mic className="size-4 shrink-0" />
                                    <div>
                                        <div className="font-medium">
                                            {t("recorder.modeMic")}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {t("recorder.modeMicDesc")}
                                        </div>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSourceMode("tab-and-mic")}
                                    className={cn(
                                        "squircle flex items-center gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left text-small transition-colors",
                                        sourceMode === "tab-and-mic"
                                            ? "border-strong/30 bg-surface text-strong"
                                            : "border-border text-subtle hover:text-strong",
                                    )}
                                >
                                    <MonitorSpeaker className="size-4 shrink-0" />
                                    <div>
                                        <div className="font-medium">
                                            {t("recorder.modeTab")}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {t("recorder.modeTabDesc")}
                                        </div>
                                    </div>
                                </button>
                            </div>

                            {audioDevices.length > 0 ? (
                                <div className="flex items-center gap-2">
                                    <label
                                        htmlFor="web-recorder-mic-select"
                                        className="shrink-0 text-xs text-muted-foreground"
                                    >
                                        {t("recorder.inputLabel")}
                                    </label>
                                    <select
                                        id="web-recorder-mic-select"
                                        value={selectedDeviceId}
                                        onChange={(e) =>
                                            setSelectedDeviceId(e.target.value)
                                        }
                                        className="h-8 min-w-0 flex-1 rounded-[var(--radius-small)] border border-input bg-background px-2 text-xs text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                    >
                                        <option value="">
                                            {t("recorder.defaultMic")}
                                        </option>
                                        {audioDevices.map((dev) => (
                                            <option
                                                key={dev.deviceId}
                                                value={dev.deviceId}
                                            >
                                                {dev.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    <div className="squircle flex flex-col gap-3 rounded-[var(--radius-control)] border border-border bg-surface/60 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                                <span
                                    className={cn(
                                        "size-2.5 shrink-0 rounded-full",
                                        status === "recording"
                                            ? "animate-pulse bg-rose-500"
                                            : status === "paused"
                                              ? "bg-amber-400"
                                              : status === "stopped"
                                                ? "bg-emerald-500"
                                                : "bg-muted-foreground/40",
                                    )}
                                />
                                <span className="font-mono text-base font-semibold tabular-nums text-strong">
                                    {formatSegmentTimestamp(elapsedSeconds)}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {status === "recording"
                                        ? activeMicLabel
                                            ? `${t("recorder.statusRecording")} (${activeMicLabel})`
                                            : t("recorder.statusRecording")
                                        : status === "paused"
                                          ? t("recorder.statusPaused")
                                          : status === "stopped"
                                            ? recordedBlob
                                                ? `${t("recorder.statusReady")} (${formatByteSize(recordedBlob.size)})`
                                                : t("recorder.statusReady")
                                            : status === "uploading"
                                              ? t("recorder.statusUploading")
                                              : t("recorder.statusReady")}
                                </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                {status === "idle" ? (
                                    <Button
                                        type="button"
                                        variant="ink"
                                        size="compact"
                                        onClick={() => void startRecording()}
                                    >
                                        <Mic className="size-3.5" />
                                        {t("recorder.start")}
                                    </Button>
                                ) : null}

                                {isRecordingActive ? (
                                    <>
                                        <Button
                                            type="button"
                                            variant="quiet"
                                            size="compact"
                                            onClick={togglePause}
                                        >
                                            {status === "paused" ? (
                                                <>
                                                    <Play className="size-3.5" />
                                                    {t("recorder.resume")}
                                                </>
                                            ) : (
                                                <>
                                                    <Pause className="size-3.5" />
                                                    {t("recorder.pause")}
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ink"
                                            size="compact"
                                            onClick={stopRecording}
                                        >
                                            <Square className="size-3" />
                                            {t("recorder.stop")}
                                        </Button>
                                    </>
                                ) : null}

                                {status === "stopped" ? (
                                    <>
                                        <Button
                                            type="button"
                                            variant="quiet"
                                            size="compact"
                                            onClick={resetSession}
                                        >
                                            {t("recorder.discard")}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ink"
                                            size="compact"
                                            disabled={hasEmptyBlob}
                                            onClick={() =>
                                                void handleUploadRecording()
                                            }
                                        >
                                            <Upload className="size-3.5" />
                                            {t("recorder.save")}
                                        </Button>
                                    </>
                                ) : null}

                                {status === "uploading" ? (
                                    <Button
                                        type="button"
                                        variant="ink"
                                        size="compact"
                                        disabled
                                    >
                                        <Loader2 className="size-3.5 animate-spin" />
                                        {t("recorder.saving")}
                                    </Button>
                                ) : null}
                            </div>
                        </div>

                        {status === "stopped" && previewUrl ? (
                            <div className="flex flex-col gap-2 rounded-[var(--radius-small)] border border-border/70 bg-background/80 p-2.5">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{t("recorder.previewTitle")}</span>
                                    {activeMicLabel ? (
                                        <span className="truncate">
                                            {activeMicLabel}
                                        </span>
                                    ) : null}
                                </div>
                                {/* biome-ignore lint/a11y/useMediaCaption: Freshly recorded raw audio preview has no captions yet */}
                                <audio
                                    controls
                                    preload="metadata"
                                    src={previewUrl}
                                    aria-label={t(
                                        "dashboard.recorder.previewAudioAria",
                                    )}
                                    className="h-9 w-full"
                                />
                                {!capturedSignal ? (
                                    <p className="flex items-center gap-1.5 text-xs text-amber-500">
                                        <AlertTriangle className="size-3.5 shrink-0" />
                                        {t("recorder.silentPreviewWarning")}
                                    </p>
                                ) : null}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                <canvas
                                    ref={canvasRef}
                                    width={520}
                                    height={56}
                                    aria-label={t(
                                        "dashboard.recorder.levelMeterAria",
                                    )}
                                    className="h-14 w-full rounded-[var(--radius-small)] bg-background/70"
                                />
                                {status === "recording" ? (
                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                        <span>
                                            {liveLevel > 0.04
                                                ? t("recorder.voiceDetected")
                                                : t("recorder.listening")}
                                        </span>
                                        <div
                                            aria-hidden="true"
                                            className="h-1.5 w-24 overflow-hidden rounded-full bg-border"
                                        >
                                            <div
                                                className="h-full rounded-full bg-orange-500 transition-[width] duration-75"
                                                style={{
                                                    width: `${Math.round(liveLevel * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        )}

                        {noSignalWarning && isRecordingActive ? (
                            <div className="flex items-start gap-2 rounded-[var(--radius-small)] border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-500">
                                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                <span>
                                    {t("recorder.noSignalWarning", {
                                        device: activeMicLabel
                                            ? ` (${activeMicLabel})`
                                            : "",
                                    })}
                                </span>
                            </div>
                        ) : null}

                        {hasEmptyBlob ? (
                            <div className="flex items-start gap-2 rounded-[var(--radius-small)] border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-500">
                                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                <span>{t("recorder.emptyBlobWarning")}</span>
                            </div>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {t("recorder.liveHighlights")}
                            </span>
                            <div className="flex items-center gap-1.5">
                                {canSnapTab ? (
                                    <Button
                                        type="button"
                                        variant="quiet"
                                        size="compact"
                                        disabled={ocrProgress !== null}
                                        onClick={() =>
                                            void handleSnapSharedTab()
                                        }
                                    >
                                        <Camera className="size-3.5" />
                                        {t("recorder.snapTab")}
                                    </Button>
                                ) : null}
                                <Button
                                    type="button"
                                    variant="quiet"
                                    size="compact"
                                    disabled={ocrProgress !== null}
                                    onClick={() =>
                                        slideInputRef.current?.click()
                                    }
                                    title={t(
                                        "dashboard.recorder.attachSlideTitle",
                                    )}
                                >
                                    {ocrProgress ? (
                                        <>
                                            <Loader2 className="size-3.5 animate-spin" />
                                            {ocrProgressLabel(ocrProgress, t)}
                                        </>
                                    ) : (
                                        <>
                                            <ImagePlus className="size-3.5" />
                                            {t("recorder.slideOcr")}
                                        </>
                                    )}
                                </Button>
                                <input
                                    ref={slideInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        e.target.value = "";
                                        void handleSlideFileSelected(f);
                                    }}
                                />
                            </div>
                        </div>

                        <form
                            className="flex gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                addHighlight();
                            }}
                        >
                            <input
                                type="text"
                                value={highlightDraft}
                                onChange={(e) =>
                                    setHighlightDraft(e.target.value)
                                }
                                placeholder={t(
                                    "recorder.highlightPlaceholder",
                                    {
                                        time: formatSegmentTimestamp(
                                            elapsedSeconds,
                                        ),
                                    },
                                )}
                                className="h-9 flex-1 rounded-[var(--radius-control)] border border-input bg-background px-3 text-small text-strong outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                            />
                            <Button
                                type="submit"
                                variant="quiet"
                                size="compact"
                                disabled={!highlightDraft.trim()}
                                className="h-9"
                            >
                                <Bookmark className="size-3.5" />
                                {t("recorder.mark")}
                            </Button>
                        </form>

                        {highlights.length > 0 || slides.length > 0 ? (
                            <div className="flex max-h-48 flex-col gap-2 overflow-y-auto pt-1">
                                {highlights.map((h) => (
                                    <div
                                        key={h.id}
                                        className="flex items-start justify-between gap-2 rounded-[var(--radius-small)] border border-border bg-surface/50 px-2.5 py-1.5 text-xs"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <span className="mr-2 font-mono font-medium text-strong">
                                                [
                                                {formatSegmentTimestamp(
                                                    h.timestampSeconds,
                                                )}
                                                ]
                                            </span>
                                            <span className="text-foreground">
                                                {h.text}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={t(
                                                "dashboard.recorder.removeHighlightAria",
                                            )}
                                            onClick={() =>
                                                setHighlights((prev) =>
                                                    prev.filter(
                                                        (x) => x.id !== h.id,
                                                    ),
                                                )
                                            }
                                            className="text-muted-foreground hover:text-strong"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                ))}

                                {slides.map((s) => (
                                    <div
                                        key={s.id}
                                        className="flex items-start justify-between gap-2 rounded-[var(--radius-small)] border border-border bg-surface/70 px-2.5 py-2 text-xs"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="mb-1 flex items-center gap-2 font-medium text-strong">
                                                <span className="font-mono">
                                                    [
                                                    {formatSegmentTimestamp(
                                                        s.timestampSeconds,
                                                    )}
                                                    ]
                                                </span>
                                                <span>{s.label} (OCR)</span>
                                            </div>
                                            <p className="line-clamp-3 whitespace-pre-wrap text-subtle">
                                                {s.ocrText}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={t(
                                                "dashboard.recorder.removeSlideAria",
                                            )}
                                            onClick={() =>
                                                setSlides((prev) =>
                                                    prev.filter(
                                                        (x) => x.id !== s.id,
                                                    ),
                                                )
                                            }
                                            className="text-muted-foreground hover:text-strong"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
