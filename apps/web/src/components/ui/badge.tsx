import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-200",
        className,
      )}
    >
      {children}
    </span>
  );
}

