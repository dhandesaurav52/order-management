"use client";

import Link from "next/link";
import { Bell, Globe2, MoonStar, SunMedium } from "lucide-react";
import { useTheme } from "next-themes";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function Topbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const { notifications, locale, setLocale, logout, user } = useApp();

  return (
    <div className="sticky top-0 z-20 border-b border-white/8 bg-[rgba(6,17,28,0.78)] px-4 py-4 backdrop-blur-2xl sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.32em] text-slate-500">Live Workspace</div>
          <div className="mt-1 text-xl font-semibold text-white">
            {user ? `Welcome back, ${user.fullName.split(" ")[0]}` : "SignalX Pro"}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge className="border-white/10 bg-white/5 text-slate-300">
            <Bell size={12} className="mr-1" />
            {notifications.length} {t(locale, "notifications")}
          </Badge>
          <div className="flex items-center rounded-2xl border border-white/10 bg-white/5 px-3">
            <Globe2 size={14} className="text-slate-400" />
            <select
              value={locale}
              onChange={(event) => setLocale(event.target.value as typeof locale)}
              className="h-10 bg-transparent px-2 text-sm text-slate-100 outline-none"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="ar">AR</option>
            </select>
          </div>
          <Button
            variant="secondary"
            className="h-10 w-10 px-0"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            {resolvedTheme === "dark" ? <SunMedium size={16} /> : <MoonStar size={16} />}
          </Button>
          {user ? (
            <Button variant="ghost" onClick={logout}>
              {t(locale, "logout")}
            </Button>
          ) : (
            <Link href="/login">
              <Button>Login</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

