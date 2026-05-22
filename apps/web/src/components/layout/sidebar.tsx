"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartCandlestick, CreditCard, LayoutDashboard, LifeBuoy, NotebookPen, Shield, Signal } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/signals", label: "Signals", icon: Signal },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/support", label: "Support", icon: LifeBuoy },
  { href: "/pricing", label: "Pricing", icon: CreditCard },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useApp();

  return (
    <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 border-r border-white/8 bg-black/20 p-5 backdrop-blur-xl lg:block">
      <div className="flex h-full flex-col">
        <Link href="/" className="rounded-[30px] border border-cyan-400/20 bg-cyan-400/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-300/15 text-cyan-200">
              <ChartCandlestick size={24} />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/80">SignalX Pro</div>
              <div className="mt-1 text-lg font-semibold text-white">Forex Intelligence</div>
            </div>
          </div>
        </Link>

        <nav className="mt-8 space-y-2">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center justify-between rounded-2xl border px-4 py-3 text-sm transition",
                  active
                    ? "border-cyan-400/25 bg-cyan-400/12 text-cyan-100"
                    : "border-transparent bg-white/0 text-slate-300 hover:border-white/10 hover:bg-white/5",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon size={17} />
                  {link.label}
                </span>
              </Link>
            );
          })}

          {user?.role === "ADMIN" ? (
            <Link
              href="/admin"
              className={cn(
                "mt-4 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition",
                pathname === "/admin"
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-100"
                  : "border-transparent text-slate-300 hover:border-white/10 hover:bg-white/5",
              )}
            >
              <Shield size={17} />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="mt-auto rounded-[28px] border border-white/10 bg-white/5 p-4">
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Plan</div>
          <div className="mt-2 flex items-center justify-between">
            <div className="text-lg font-semibold text-white">{user?.subscriptionPlan ?? "Guest"}</div>
            <Badge className="border-cyan-400/20 bg-cyan-400/10 text-cyan-100">
              {user?.isPremium ? "Unlocked" : "Starter"}
            </Badge>
          </div>
        </div>
      </div>
    </aside>
  );
}

