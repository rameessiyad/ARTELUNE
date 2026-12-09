import { RedirectIfAuthenticated } from "@/features/auth/auth-gate";

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return <RedirectIfAuthenticated>{children}</RedirectIfAuthenticated>;
}