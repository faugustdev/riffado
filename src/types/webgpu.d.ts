interface GPUAdapter {
    readonly features: ReadonlySet<string>;
}

interface GPU {
    requestAdapter(
        options?: Record<string, unknown>,
    ): Promise<GPUAdapter | null>;
}
