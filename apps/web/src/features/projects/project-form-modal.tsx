"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { PROJECT_TYPES } from "@/config/project-types";
import { FormError } from "@/features/auth/login-form";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { ApiError } from "@/lib/api/client";
import { projectsApi } from "@/lib/api/projects";
import { cn } from "@/lib/utils";
import type { Project, ProjectType } from "@/types/api";

interface Props {
  open: boolean;
  project?: Project; // present => edit mode
  defaultType?: ProjectType;
  onClose: () => void;
  onSaved: () => void;
}

export function ProjectFormModal({ open, project, defaultType, onClose, onSaved }: Props) {
  const { current } = useWorkspace();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ProjectType>("custom");
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset the form each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setName(project?.name ?? "");
    setDescription(project?.description ?? "");
    setType(project?.project_type ?? defaultType ?? "social_media");
    setNameError(undefined);
    setFormError(null);
    setSaving(false);
  }, [open, project, defaultType]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setNameError("Give your project a name");
    if (!project && !current) return setFormError("No workspace selected");
    setSaving(true);
    setFormError(null);
    const payload = { name: name.trim(), description: description.trim() || null, project_type: type };
    try {
      if (project) await projectsApi.update(project.id, payload);
      else await projectsApi.create(current!.id, payload);
      onSaved();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong");
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "Create a new design"}
      description={project ? "Update the details of this project." : "Name your project and choose a format."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" form="project-form" loading={saving}>{project ? "Save changes" : "Create project"}</Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate className="space-y-5">
        <FormError message={formError} />
        <Field label="Project name" error={nameError}>
          {(p) => <Input {...p} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="e.g. Summer launch campaign" autoFocus />}
        </Field>
        <Field label="Description (optional)">
          {(p) => <Textarea {...p} value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project for?" rows={3} />}
        </Field>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Category</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PROJECT_TYPES.map((t) => {
              const active = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType(t.value)}
                  className={cn(
                    "relative flex items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                    active ? "border-primary bg-primary-soft dark:shadow-select" : "border-border hover:border-primary/40 hover:bg-hover",
                  )}
                >
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md", active ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary")}>
                    <t.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{t.label}</span>
                    <span className="block truncate text-xs text-muted">{t.size}</span>
                  </span>
                  {active && <Check className="absolute right-2 top-2 h-3.5 w-3.5 text-primary" />}
                </button>
              );
            })}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}