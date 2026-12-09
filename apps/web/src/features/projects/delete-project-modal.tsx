"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { FormError } from "@/features/auth/login-form";
import { ApiError } from "@/lib/api/client";
import { projectsApi } from "@/lib/api/projects";
import type { Project } from "@/types/api";

export function DeleteProjectModal({ project, onClose, onDeleted }: { project: Project | null; onClose: () => void; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<Project | null>(null); // keeps the name visible during the exit animation
  useEffect(() => { if (project) { setLast(project); setBusy(false); setError(null); } }, [project]);

  async function confirm() {
    if (!project) return;
    setBusy(true);
    try {
      await projectsApi.remove(project.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the project");
      setBusy(false);
    }
  }

  return (
    <Modal
      open={!!project}
      onClose={onClose}
      title="Delete project?"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={confirm} loading={busy}>Delete project</Button>
        </>
      }
    >
      <div className="space-y-3">
        <FormError message={error} />
        <p className="text-sm leading-relaxed text-muted">
          <span className="font-medium text-foreground">{last?.name}</span> will be permanently deleted. This can&apos;t be undone.
        </p>
      </div>
    </Modal>
  );
}