import {
    OCR,
    type OCRImageInput,
    type OCRSize,
    type ProgressInfo,
} from "runonweb/ocr";

export interface BrowserOcrProgress {
    status: "loading-model" | "recognizing";
    progress?: number;
}

export interface BrowserOcrExtraction {
    text: string;
    lineCount: number;
    confidence: number;
}

let cachedOcr: OCR | null = null;
let cachedSize: OCRSize | null = null;
let activeProgressListener: ((info: ProgressInfo) => void) | null = null;

function getSharedOcr(size: OCRSize): OCR {
    if (cachedOcr && cachedSize === size) {
        return cachedOcr;
    }
    if (cachedOcr) {
        void cachedOcr.dispose();
        cachedOcr = null;
        cachedSize = null;
    }
    cachedSize = size;
    cachedOcr = new OCR({
        size,
        device: "auto",
        onProgress: (info) => {
            activeProgressListener?.(info);
        },
    });
    return cachedOcr;
}

/**
 * Extract text from a slide screenshot or whiteboard image 100% locally in
 * the browser using PP-OCRv6 (`runonweb/ocr`). Models are cached in Cache Storage.
 */
export async function extractSlideTextInBrowser(
    image: OCRImageInput,
    options: {
        size?: OCRSize;
        onProgress?: (progress: BrowserOcrProgress) => void;
    } = {},
): Promise<BrowserOcrExtraction> {
    const size = options.size ?? "small";
    const ocr = getSharedOcr(size);

    const listener = (info: ProgressInfo) => {
        if (info.status === "recognizing") {
            options.onProgress?.({ status: "recognizing" });
            return;
        }
        if (info.status === "ready" || info.status === "done") return;
        const pct =
            typeof info.progress === "number"
                ? Math.max(0, Math.min(100, Math.round(info.progress)))
                : undefined;
        options.onProgress?.({ status: "loading-model", progress: pct });
    };

    activeProgressListener = listener;
    try {
        options.onProgress?.({ status: "loading-model", progress: 0 });
        await ocr.load();
        options.onProgress?.({ status: "recognizing" });
        const result = await ocr.read(image);
        const text =
            result.text.trim() ||
            result.lines
                .map((l) => l.text.trim())
                .filter(Boolean)
                .join("\n");
        return {
            text,
            lineCount: result.lines.length,
            confidence: result.confidence,
        };
    } finally {
        if (activeProgressListener === listener) {
            activeProgressListener = null;
        }
    }
}

/** Grab a single video frame from a live `MediaStream` (e.g. shared screen/tab) as a canvas. */
export async function captureVideoFrameToCanvas(
    stream: MediaStream,
): Promise<HTMLCanvasElement> {
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) {
        throw new Error("No shared screen/tab video track is active");
    }

    const video = document.createElement("video");
    video.srcObject = new MediaStream([videoTrack]);
    video.muted = true;
    video.playsInline = true;
    await video.play();

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(video, 0, 0, width, height);

    video.pause();
    video.srcObject = null;
    return canvas;
}
