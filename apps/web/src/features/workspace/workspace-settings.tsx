"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { FormError } from "@/features/auth/login-form";
import { ApiError } from "@/lib/api/client";
import { workspacesApi } from "@/lib/api/workspaces";
import { initials } from "@/lib/format";
import { useMembers } from "./use-members";
import { useWorkspace } from "./workspace-context";

export function WorkspaceDetailsCard() {
  const { current, replaceWorkspace } = useWorkspace();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(current?.name ?? "");
    setDescription(current?.description ?? "");
  }, [current]);

  if (!current) return <Skeleton className="h-64 rounded-lg" />;
  const canEdit = current.role === "owner" || current.role === "admin";
  const dirty = name.trim() !== current.name || (description.trim() || null) !== current.description;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setNameError("Workspace name must be at least 2 characters");
    setNameError(undefined);
    setError(null);
    setSaving(true);
    try {
      replaceWorkspace(await workspacesApi.update(current!.id, { name: name.trim(), description: description.trim() || null }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold">Workspace</h2>
      <p className="mt-0.5 text-sm text-muted">{canEdit ? "Name and describe your workspace." : "Only owners and admins can edit workspace details."}</p>
      <form onSubmit={save} noValidate className="mt-5 max-w-xl space-y-4">
        <FormError message={error} />
        <Field label="Workspace name" error={nameError}>
          {(p) => <Input {...p} value={name} maxLength={80} disabled={!canEdit} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Description">
          {(p) => <Textarea {...p} value={description} maxLength={500} disabled={!canEdit} rows={3} placeholder="What does this workspace hold?" onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        {canEdit && (
          <Button type="submit" loading={saving} disabled={!dirty}>
            {saved ? <><Check className="h-4 w-4" /> Saved</> : "Save changes"}
          </Button>
        )}
      </form>
    </Card>
  );
}

export function MembersCard() {
  const { current } = useWorkspace();
  const { members, error } = useMembers(current?.id);
  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold">Members</h2>
      <p className="mt-0.5 text-sm text-muted">People with access to this workspace. Invitations are coming in a later phase.</p>
      <ul className="mt-4 divide-y divide-border">
        {error && <li className="py-3 text-sm text-danger">{error}</li>}
        {!members && !error && Array.from({ length: 2 }).map((_, i) => <li key={i} className="py-3"><Skeleton className="h-9 w-full" /></li>)}
        {members?.map((m) => (
          <li key={m.id} className="flex items-center gap-3 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{initials(m.full_name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{m.full_name}</span>
              <span className="block truncate text-xs text-muted">{m.email}</span>
            </span>
            <span className="rounded-full bg-hover px-2.5 py-0.5 text-xs font-medium capitalize text-muted">{m.role}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}