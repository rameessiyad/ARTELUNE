"use client";

import { ArrowLeft, Download, Keyboard, MoreHorizontal, PanelRight, Redo2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { Tooltip } from "@/components/ui/tooltip";
import { useEditor, useHistoryState } from "../editor-context";
import { ExportModal } from "../dialogs/export-modal";
import { ShortcutsModal } from "../dialogs/shortcuts-modal";
import { ProjectTitle } from "./project-title";
import { SaveIndicator } from "./save-indicator";
import { ZoomControls } from "./zoom-controls";

export function EditorHeader({ onToggleProperties, showPropertiesToggle }: { onToggleProperties: () => void; showPropertiesToggle: boolean }) {
  const { engine, session, project } = useEditor();
  const { canUndo, canRedo } = useHistoryState();
  const router = useRouter();
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  async function goBack() {
    setLeaving(true);
    const saved = await session.flush(); // never lose work on the way out
    if (!saved && !window.confirm("Your latest changes couldn't be saved. Leave anyway?")) return setLeaving(false);
    router.push("/designs");
  }

  async function reload() {
    if (window.confirm("Reload the latest saved version? Your unsaved local edits will be discarded.")) await session.reloadLatest();
  }

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-1.5 border-b border-border bg-sidebar px-2 sm:gap-2 sm:px-3">
      <Tooltip label="Back to designs">
        <Button variant="ghost" size="sm" icon aria-label="Back to designs" onClick={goBack} loading={leaving}><ArrowLeft className="h-4 w-4" /></Button>
      </Tooltip>
      <LogoMark className="hidden h-7 w-7 shrink-0 sm:block" />
      <ProjectTitle projectId={project.id} initial={project.name} />
      <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
      <div className="flex items-center">
        <Tooltip label="Undo" shortcut="Ctrl Z"><Button variant="ghost" size="sm" icon aria-label="Undo" disabled={!canUndo} onClick={() => engine.undo()}><Undo2 className="h-4 w-4" /></Button></Tooltip>
        <Tooltip label="Redo" shortcut="Ctrl ⇧ Z"><Button variant="ghost" size="sm" icon aria-label="Redo" disabled={!canRedo} onClick={() => engine.redo()}><Redo2 className="h-4 w-4" /></Button></Tooltip>
      </div>
      <div className="hidden md:block"><ZoomControls /></div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <SaveIndicator status={session.status} onRetry={() => void session.retry()} onReload={() => void reload()} />
        {showPropertiesToggle && (
          <Tooltip label="Properties"><Button variant="ghost" size="sm" icon aria-label="Toggle properties" onClick={onToggleProperties}><PanelRight className="h-4 w-4" /></Button></Tooltip>
        )}
        <Button size="sm" onClick={() => setExportOpen(true)}><Download className="h-4 w-4" /><span className="hidden sm:inline">Export</span></Button>
        <Dropdown
          className="w-52"
          renderTrigger={({ toggle }) => <Button variant="ghost" size="sm" icon aria-label="More options" onClick={toggle}><MoreHorizontal className="h-4 w-4" /></Button>}
        >
          {(close) => (
            <>
              <button onClick={() => { close(); setShortcutsOpen(true); }} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-hover"><Keyboard className="h-4 w-4 text-muted" /> Keyboard shortcuts</button>
              <button onClick={() => { close(); engine.fit(); }} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-hover md:hidden">Fit to screen</button>
              <button onClick={() => { close(); void session.flush(); }} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-hover">Save now <kbd className="ml-auto text-[10px] text-muted">Ctrl S</kbd></button>
            </>
          )}
        </Dropdown>
      </div>
      <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </header>
  );
}