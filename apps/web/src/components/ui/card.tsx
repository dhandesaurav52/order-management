import type { HTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

export function Card({ children, className, ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,31,47,0.95),rgba(8,17,28,0.92))] p-5 shadow-glass backdrop-blur-xl",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

