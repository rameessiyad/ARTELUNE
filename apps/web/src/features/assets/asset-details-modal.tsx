"use client";

import { Check, Copy, Pencil, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Select } from "@/components/ui/select";
import { resolveAssetUrl } from "@/lib/api/assets";
import { formatDate } from "@/lib/format";
import type { Asset, AssetFolder } from "@/types/api";
import { AssetThumb } from "./asset-thumb";
import { flattenFolders } from "./folder-tree";
import { formatBytes } from "./validation";

interface Props {
  asset: Asset | null;
  folders: AssetFolder[];
  onClose: () => void;
  onRename: (a: Asset) => void;
  onDelete: (a: Asset) => void;
  onToggleFavorite: (a: Asset) => void;
  onMove: (a: Asset, folderId: string | null) => void;
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 text-sm last:border-0">
    <dt className="text-muted">{k}</dt>
    <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
  </div>
);

export function AssetDetailsModal({ asset, folders, onClose, onRename, onDelete, onToggleFavorite, onMove }: Props) {
  const toast = useToast();
  const [shown, setShown] = useState<Asset | null>(null); // keeps content mounted through the exit animation
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (asset) setShown(asset); }, [asset]);
  const a = asset ?? shown;

  async function copy() {
    if (!a) return;
    try {
      await navigator.clipboard.writeText(resolveAssetUrl(a.asset_url));
      setCopied(true);
      toast.success("Asset URL copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't access the clipboard");
    }
  }

  return (
    <Modal open={!!asset} onClose={onClose} size="lg" title="Asset details">
      {a && (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <AssetThumb asset={a} className="aspect-square rounded-lg border border-border" />
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold" title={a.name}>{a.name}</h3>
            <dl className="mt-3">
              <Row k="Type" v={a.file_type.toUpperCase()} />
              <Row k="Dimensions" v={a.width && a.height ? `${a.width} × ${a.height} px` : "—"} />
              <Row k="File size" v={formatBytes(a.file_size)} />
              <Row k="Original file" v={a.original_filename} />
              <Row k="Uploaded" v={formatDate(a.created_at)} />
            </dl>
            <label className="mt-4 block text-xs font-medium text-muted">Folder
              <Select aria-label="Folder" value={a.folder_id ?? ""} onChange={(e) => onMove(a, e.target.value || null)} className="mt-1 w-full">
                <option value="">No folder</option>
                {flattenFolders(folders).map(({ folder, depth }) => <option key={folder.id} value={folder.id}>{" ".repeat(depth)}{folder.name}</option>)}
              </Select>
            </label>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => onToggleFavorite(a)} aria-pressed={a.is_favorite}>
                <Star className={a.is_favorite ? "h-4 w-4 fill-current text-accent" : "h-4 w-4"} /> {a.is_favorite ? "Favorited" : "Favorite"}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onRename(a)}><Pencil className="h-4 w-4" /> Rename</Button>
              <Button variant="secondary" size="sm" onClick={copy}>{copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />} Copy URL</Button>
              <Button variant="ghost" size="sm" onClick={() => onDelete(a)} className="text-danger hover:text-danger"><Trash2 className="h-4 w-4" /> Delete</Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
