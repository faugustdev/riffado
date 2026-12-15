/** Build a safe lowercase download filename with the given extension. */
export function sanitizeExportFilename(title: string, ext: string): string {
    const clean = title
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-z0-9_]+/gi, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();
    return `${clean || "mind-map"}.${ext.replace(/^\./, "")}`;
}

export interface MindMapExportOptions {
    backgroundColor?: string;
    textColor?: string;
    /** Explicit world-space bounds for uncropped full-diagram export. */
    bounds?: {
        minX: number;
        minY: number;
        width: number;
        height: number;
    };
}

/**
 * Serialize a rendered mind map `<svg>` element into a standalone SVG string
 * with explicit `xmlns`, dimensions, viewBox, and solid background fill.
 * When `options.bounds` is supplied, resets interactive pan/zoom transforms so
 * the full diagram exports cleanly without clipping.
 */
export function serializeMindMapSvg(
    svg: SVGSVGElement,
    options: MindMapExportOptions = {},
): string {
    const bg = options.backgroundColor || "#0f1115";
    const fg = options.textColor || "#f5f5f5";
    const clone = svg.cloneNode(true) as SVGSVGElement;

    const bounds = options.bounds;
    let width: number;
    let height: number;
    let viewBox: string;

    if (bounds && bounds.width > 0 && bounds.height > 0) {
        width = Math.ceil(bounds.width);
        height = Math.ceil(bounds.height);
        viewBox = `${Math.floor(bounds.minX)} ${Math.floor(bounds.minY)} ${width} ${height}`;
        const viewport = clone.querySelector("[data-mindmap-viewport]");
        if (viewport) {
            viewport.removeAttribute("transform");
        }
    } else {
        const rect = svg.getBoundingClientRect();
        width = Math.max(Math.round(rect.width || 1200), 600);
        height = Math.max(Math.round(rect.height || 700), 400);
        viewBox = `0 0 ${width} ${height}`;
    }

    // Remove interactive-only decorative patterns that don't need exporting at origin offset.
    for (const el of clone.querySelectorAll("[data-mindmap-export-ignore]")) {
        el.remove();
    }

    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("xmlns:xhtml", "http://www.w3.org/1999/xhtml");
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));
    clone.setAttribute("viewBox", viewBox);

    const styleEl = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "style",
    );
    styleEl.textContent = `
        svg { background: ${bg}; color: ${fg}; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        text { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    `;
    clone.insertBefore(styleEl, clone.firstChild);

    const bgRect = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "rect",
    );
    const [vx, vy] = viewBox.split(" ");
    bgRect.setAttribute("x", vx ?? "0");
    bgRect.setAttribute("y", vy ?? "0");
    bgRect.setAttribute("width", String(width));
    bgRect.setAttribute("height", String(height));
    bgRect.setAttribute("fill", bg);
    clone.insertBefore(bgRect, styleEl.nextSibling);

    const serializer = new XMLSerializer();
    return `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
}

/** Trigger a browser file download from a text payload. */
export function downloadTextFile(
    content: string,
    filename: string,
    mimeType: string,
): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Rasterize a rendered mind map SVG onto a 2x HiDPI canvas and download as PNG. */
export async function exportMindMapPng(
    svg: SVGSVGElement,
    filename: string,
    options: MindMapExportOptions = {},
): Promise<void> {
    const svgString = serializeMindMapSvg(svg, options);
    const rect = svg.getBoundingClientRect();
    const width = Math.ceil(
        options.bounds?.width || Math.max(Math.round(rect.width || 1200), 600),
    );
    const height = Math.ceil(
        options.bounds?.height || Math.max(Math.round(rect.height || 700), 400),
    );
    const maxDim = 4096;
    const scale = Math.min(2, maxDim / Math.max(width, height, 1));

    const svgBlob = new Blob([svgString], {
        type: "image/svg+xml;charset=utf-8",
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () =>
                reject(new Error("Could not render mind map image"));
            image.src = svgUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D context unavailable");

        ctx.fillStyle = options.backgroundColor || "#0f1115";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);

        const pngBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("Failed to encode PNG"));
            }, "image/png");
        });

        const pngUrl = URL.createObjectURL(pngBlob);
        const anchor = document.createElement("a");
        anchor.href = pngUrl;
        anchor.download = filename;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
    } finally {
        URL.revokeObjectURL(svgUrl);
    }
}
