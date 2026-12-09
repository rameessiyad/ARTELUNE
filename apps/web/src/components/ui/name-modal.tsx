"use client";

import { useEffect, useState } from "react";
import { Button } from "./button";
import { Field, Input } from "./field";
import { Modal } from "./modal";

interface Props {
  open: boolean;
  title: string;
  label: string;
  initialValue?: string;
  submitLabel: string;
  maxLength?: number;
  onClose: () => void;
  /** Return false to keep the dialog open (e.g. the API rejected the name). */
  onSubmit: (value: string) => Promise<boolean | void> | boolean | void;
}

/** Single-field dialog for naming/renaming things (folders, assets). */
export function NameModal({ open, title, label, initialValue = "", submitLabel, maxLength = 80, onClose, onSubmit }: Props) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setValue(initialValue); setBusy(false); } }, [open, initialValue]);
  const trimmed = value.trim();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!trimmed) return;
    setBusy(true);
    const ok = await onSubmit(trimmed);
    setBusy(false);
    if (ok !== false) onClose();
  }

  return (
    <Modal open={open} onClose={onClose} size="sm" title={title}>
      <form onSubmit={submit} className="space-y-5">
        <Field label={label}>{(p) => <Input {...p} value={value} maxLength={maxLength} autoFocus onChange={(e) => setValue(e.target.value)} />}</Field>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy} disabled={!trimmed}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
