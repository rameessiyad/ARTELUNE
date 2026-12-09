"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Project, ProjectType } from "@/types/api";
import { DeleteProjectModal } from "./delete-project-modal";
import { ProjectFormModal } from "./project-form-modal";

interface ProjectsActions {
  /** Increments after any create/update/delete so list hooks refetch. */
  version: number;
  createProject: (type?: ProjectType) => void;
  editProject: (project: Project) => void;
  deleteProject: (project: Project) => void;
}

const ProjectsContext = createContext<ProjectsActions | null>(null);

export function useProjectActions() {
  const ctx = useContext(ProjectsContext);
  if (!ctx) throw new Error("useProjectActions must be used within ProjectsProvider");
  return ctx;
}

type Dialog = { kind: "form"; project?: Project; type?: ProjectType } | { kind: "delete"; project: Project } | null;

/** Owns the project create/edit/delete dialogs so any screen can trigger them. */
export function ProjectsProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [version, setVersion] = useState(0);
  const close = useCallback(() => setDialog(null), []);
  const changed = useCallback(() => { setVersion((v) => v + 1); setDialog(null); }, []);

  const value = useMemo<ProjectsActions>(
    () => ({
      version,
      createProject: (type) => setDialog({ kind: "form", type }),
      editProject: (project) => setDialog({ kind: "form", project }),
      deleteProject: (project) => setDialog({ kind: "delete", project }),
    }),
    [version],
  );

  return (
    <ProjectsContext.Provider value={value}>
      {children}
      <ProjectFormModal open={dialog?.kind === "form"} project={dialog?.kind === "form" ? dialog.project : undefined} defaultType={dialog?.kind === "form" ? dialog.type : undefined} onClose={close} onSaved={changed} />
      <DeleteProjectModal project={dialog?.kind === "delete" ? dialog.project : null} onClose={close} onDeleted={changed} />
    </ProjectsContext.Provider>
  );
}