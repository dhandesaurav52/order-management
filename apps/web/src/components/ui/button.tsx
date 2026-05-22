import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger";
  }
>;

export function Button({ children, className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border px-4 py-2 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" &&
          "border-cyan-400/30 bg-cyan-400/15 text-cyan-100 shadow-[0_0_30px_rgba(55,214,255,0.14)] hover:bg-cyan-400/20",
        variant === "secondary" &&
          "border-white/10 bg-white/6 text-slate-100 hover:border-white/20 hover:bg-white/10",
        variant === "ghost" && "border-transparent bg-transparent text-slate-300 hover:bg-white/6",
        variant === "danger" && "border-rose-400/20 bg-rose-500/10 text-rose-200 hover:bg-rose-500/15",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

