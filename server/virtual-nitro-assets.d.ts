declare module "#nitro/virtual/public-assets" {
  export function getAsset(id: string): import("nitro/types").PublicAsset | null;
}
