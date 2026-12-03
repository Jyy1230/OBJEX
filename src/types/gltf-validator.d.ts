declare module "gltf-validator" {
  export function validateBytes(bytes: Uint8Array, options?: {
    format?: "glb" | "gltf";
    maxIssues?: number;
    writeTimestamp?: boolean;
    externalResourceFunction?: (uri: string) => Promise<Uint8Array>;
  }): Promise<{ issues: { numErrors: number; numWarnings: number; truncated?: boolean; messages: { code: string; message: string; severity: number }[] } }>;
}
