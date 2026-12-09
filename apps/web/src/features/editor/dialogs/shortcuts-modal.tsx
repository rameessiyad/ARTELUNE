"use client";

import { Modal } from "@/components/ui/modal";
import { SHORTCUTS } from "../use-editor-shortcuts";

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="sm" title="Keyboard shortcuts">
      <dl className="divide-y divide-border text-sm">
        {SHORTCUTS.map((s) => (
          <div key={s.keys} className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-muted">{s.action}</dt>
            <dd><kbd className="rounded-md border border-border bg-background px-2 py-0.5 font-sans text-xs">{s.keys}</kbd></dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}