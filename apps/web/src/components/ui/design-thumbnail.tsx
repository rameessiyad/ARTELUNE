import { cn } from "@/lib/utils";

export type ThumbnailVariant = "poster" | "social" | "logo" | "deck" | "banner" | "card";

interface Props {
  variant: ThumbnailVariant;
  colors: [string, string, string];
  className?: string;
}

/** Abstract SVG preview used as placeholder artwork until real renders exist. */
export function DesignThumbnail({ variant, colors: [a, b, c], className }: Props) {
  return (
    <svg viewBox="0 0 160 120" className={cn("h-full w-full", className)} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {variant === "poster" && (
        <>
          <rect width="160" height="120" fill={a} />
          <circle cx="112" cy="46" r="34" fill={b} />
          <rect x="18" y="70" width="70" height="8" rx="2" fill="#fff" />
          <rect x="18" y="86" width="46" height="5" rx="2" fill="#fff" opacity=".6" />
          <circle cx="40" cy="34" r="10" fill={c} />
        </>
      )}
      {variant === "social" && (
        <>
          <rect width="160" height="120" fill={b} />
          <rect x="22" y="18" width="116" height="84" rx="8" fill="#fff" />
          <rect x="34" y="30" width="48" height="48" rx="6" fill={a} />
          <rect x="92" y="32" width="34" height="6" rx="2" fill={c} />
          <rect x="92" y="46" width="26" height="4" rx="2" fill="#cfd3e4" />
          <rect x="92" y="56" width="30" height="4" rx="2" fill="#cfd3e4" />
          <rect x="34" y="86" width="60" height="6" rx="3" fill="#e6e8f2" />
        </>
      )}
      {variant === "logo" && (
        <>
          <rect width="160" height="120" fill="#fff" />
          <path d="M80 26 L110 78 H50 Z" fill={a} />
          <path d="M80 26 L95 52 L65 52 Z" fill={b} />
          <rect x="52" y="90" width="56" height="6" rx="3" fill={c} />
        </>
      )}
      {variant === "deck" && (
        <>
          <rect width="160" height="120" fill={c} />
          <rect x="16" y="20" width="84" height="12" rx="3" fill="#fff" />
          <rect x="16" y="40" width="60" height="6" rx="3" fill="#fff" opacity=".6" />
          <rect x="16" y="54" width="52" height="6" rx="3" fill="#fff" opacity=".4" />
          <rect x="104" y="60" width="40" height="44" rx="6" fill={a} />
          <circle cx="124" cy="46" r="12" fill={b} />
        </>
      )}
      {variant === "banner" && (
        <>
          <rect width="160" height="120" fill={a} />
          <path d="M0 90 Q40 60 80 84 T160 70 V120 H0Z" fill={b} />
          <path d="M0 104 Q50 84 100 102 T160 94 V120 H0Z" fill={c} />
          <rect x="18" y="22" width="76" height="10" rx="3" fill="#fff" />
          <rect x="18" y="40" width="48" height="5" rx="2" fill="#fff" opacity=".6" />
        </>
      )}
      {variant === "card" && (
        <>
          <rect width="160" height="120" fill="#f1f2f9" />
          <rect x="30" y="22" width="100" height="76" rx="6" fill="#fff" />
          <rect x="30" y="22" width="100" height="22" rx="6" fill={b} />
          <circle cx="48" cy="62" r="9" fill={a} />
          <rect x="64" y="56" width="50" height="5" rx="2" fill={c} />
          <rect x="64" y="68" width="36" height="4" rx="2" fill="#cfd3e4" />
          <rect x="42" y="84" width="76" height="4" rx="2" fill="#e6e8f2" />
        </>
      )}
    </svg>
  );
}
