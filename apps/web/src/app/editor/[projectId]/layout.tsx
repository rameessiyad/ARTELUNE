import { RequireAuth } from "@/features/auth/auth-gate";

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}