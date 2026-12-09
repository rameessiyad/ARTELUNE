"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { useArtboard, useEditor } from "../editor-context";
import { EXPORT_SCALES, ExportError, assertExportable, downloadBlob, exportSize, renderPng } from "../engine/export";

const slug = (s: string) => s.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "design";

export function ExportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { engine, project } = useEditor();
  const art = useArtboard();
  const [scale, setScale] = useState<number>(1);
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bgTransparent = art.background === "transparent";
  const size = exportSize({ width: art.width, height: art.height }, scale);

  let tooLarge: string | null = null;
  try { assertExportable({ width: art.width, height: art.height }, scale); } catch (e) { tooLarge = e instanceof ExportError ? e.message : null; }

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const blob = await renderPng(engine.serializeDocument(), { scale, transparent: transparent || bgTransparent });
      downloadBlob(blob, `${slug(project.name)}${scale > 1 ? `@${scale}x` : ""}.png`);
      onClose();
    } catch (e) {
      setError(e instanceof ExportError ? e.message : "Export failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Export as PNG"
      description="Exports exactly the artboard, independent of your zoom."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={run} loading={busy} disabled={!!tooLarge}><Download className="h-4 w-4" /> {busy ? "Rendering…" : "Export PNG"}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium">Size</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Export scale">
            {EXPORT_SCALES.map((s) => (
              <button key={s} role="radio" aria-checked={scale === s} onClick={() => setScale(s)}
                className={cn("rounded-md border py-2 text-sm font-medium transition-colors", scale === s ? "border-primary bg-primary-soft text-primary dark:shadow-select" : "border-border text-muted hover:text-foreground")}>
                {s}×
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted tabular-nums">{size.width} × {size.height} px</p>
        </div>
        <label className={cn("flex items-start gap-2.5 text-sm", bgTransparent && "opacity-70")}>
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={transparent || bgTransparent} disabled={bgTransparent} onChange={(e) => setTransparent(e.target.checked)} />
          <span>Transparent background<span className="block text-xs text-muted">{bgTransparent ? "The artboard background is already transparent." : "Skip the artboard background color."}</span></span>
        </label>
        {(tooLarge || error) && <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{tooLarge ?? error}</p>}
      </div>
    </Modal>
  );
}