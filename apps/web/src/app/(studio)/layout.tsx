import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/features/auth/auth-gate";
import { ProjectsProvider } from "@/features/projects/projects-context";
import { WorkspaceProvider } from "@/features/workspace/workspace-context";

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <WorkspaceProvider>
        <ProjectsProvider>
          <AppShell>{children}</AppShell>
        </ProjectsProvider>
      </WorkspaceProvider>
    </RequireAuth>
  );
}