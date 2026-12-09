import { resolveAssetUrl } from "@/lib/api/assets";
import { cn } from "@/lib/utils";
import type { Asset } from "@/types/api";

/** Gallery image: lazy, async-decoded, on a checkerboard so transparency is visible. */
export function AssetThumb({ asset, className, fit = "contain" }: { asset: Pick<Asset, "asset_url" | "name">; className?: string; fit?: "contain" | "cover" }) {
  return (
    <div className={cn("checker overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={resolveAssetUrl(asset.asset_url)} alt={asset.name} loading="lazy" decoding="async" draggable={false} className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain")} />
    </div>
  );
}
