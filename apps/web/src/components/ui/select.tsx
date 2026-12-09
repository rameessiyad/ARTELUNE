import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputClass } from "./field";

/** Native <select> restyled to match inputs in both themes (keeps full keyboard/mobile behaviour). */
export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex">
      <select {...props} className={cn(inputClass, "h-9 cursor-pointer appearance-none bg-surface pr-8", className)}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    </span>
  );
}
