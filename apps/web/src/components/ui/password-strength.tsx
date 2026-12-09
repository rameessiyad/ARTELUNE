import { passwordStrength } from "@/lib/validation";
import { cn } from "@/lib/utils";

const colors = ["bg-border", "bg-danger", "bg-secondary", "bg-accent", "bg-accent"];

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  return (
    <div aria-live="polite" className="space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
            <div className={cn("h-full origin-left rounded-full transition-all duration-300", i <= score ? `${colors[score]} w-full` : "w-0")} />
          </div>
        ))}
      </div>
      <p className="h-4 text-xs text-muted">{password ? `Password strength: ${label}` : "Use 8+ characters with a letter and a number."}</p>
    </div>
  );
}