import { cn } from "@/lib/utils";

/** ARTELUNE symbol: a crescent (luna) cradling a spark of colour. The crescent follows the user's accent. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#11152B" />
      <path d="M21.5 7.2A10 10 0 1 0 24.8 21 8 8 0 0 1 21.5 7.2Z" style={{ fill: "var(--a1)" }} />
      <path d="M21.5 7.2A8 8 0 0 0 19 13.5a8 8 0 0 0 5.8 7.5 10 10 0 0 1-3.3-13.8Z" style={{ fill: "var(--a2)" }} opacity="0.9" />
      <circle cx="22.5" cy="14.5" r="2.4" fill="#26C99A" />
    </svg>
  );
}

export function Logo({ showText = true }: { showText?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className="shrink-0" />
      {showText && <span className="font-display text-[15px] font-semibold tracking-[0.2em]">ARTELUNE</span>}
    </div>
  );
}
