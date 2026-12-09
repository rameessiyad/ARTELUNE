"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import type { Asset, AssetFolder } from "@/types/api";
import { flattenFolders } from "./folder-tree";

export function MoveAssetModal({ asset, folders, onClose, onMove }: { asset: Asset | null; folders: AssetFolder[]; onClose: () => void; onMove: (a: Asset, folderId: string | null) => Promise<unknown> }) {
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (asset) { setTarget(asset.folder_id ?? ""); setBusy(false); } }, [asset]);
  return (
    <Modal
      open={!!asset}
      onClose={onClose}
      size="sm"
      title="Move to folder"
      description={asset?.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!asset || (asset.folder_id ?? "") === target} onClick={async () => { if (!asset) return; setBusy(true); await onMove(asset, target || null); setBusy(false); onClose(); }}>Move</Button>
        </>
      }
    >
      <Select aria-label="Destination folder" value={target} onChange={(e) => setTarget(e.target.value)} className="w-full">
        <option value="">No folder (library root)</option>
        {flattenFolders(folders).map(({ folder, depth }) => <option key={folder.id} value={folder.id}>{" ".repeat(depth)}{folder.name}</option>)}
      </Select>
    </Modal>
  );
}
