import Link from "next/link";
import { ArrowRight, BellRing, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { LiveTicker } from "@/components/signal/live-ticker";
import { SignalCard } from "@/components/signal/signal-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { demoSignals } from "@/lib/demo-data";

const featureCards = [
  {
    title: "Instant Signal Delivery",
    copy: "Realtime Socket.IO delivery, push-ready notification hooks, and premium audience targeting.",
    icon: Zap,
  },
  {
    title: "Compact Trader Workspace",
    copy: "Glassmorphism dashboards tuned for mobile-first monitoring, history review, and fast reaction.",
    icon: Sparkles,
  },
  {
    title: "Secure Scaling Foundation",
    copy: "JWT auth, role protection, Docker deployment, PostgreSQL schema design, and upload-safe APIs.",
    icon: ShieldCheck,
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
      <section className="rounded-[36px] border border-white/10 bg-[linear-gradient(135deg,rgba(20,37,58,0.96),rgba(7,17,28,0.94))] px-5 py-8 shadow-glass sm:px-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-6">
            <Badge className="border-cyan-400/20 bg-cyan-400/10 text-cyan-100">Forex Signal Platform</Badge>
            <div className="space-y-4">
              <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-tight text-white sm:text-5xl">
                SignalX Pro delivers fast, premium-grade trading signals on web and mobile.
              </h1>
              <p className="max-w-2xl text-base text-slate-300 sm:text-lg">
                Built for modern forex communities with realtime alerts, premium subscriptions, admin signal broadcasting,
                analytics, journal tracking, market data, and trader support in one compact dark interface.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button>
                  Launch User App
                  <ArrowRight size={15} className="ml-2" />
                </Button>
              </Link>
              <Link href="/admin">
                <Button variant="secondary">Open Admin Panel</Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Realtime</div>
                <div className="mt-2 text-2xl font-semibold text-white">1s</div>
                <div className="mt-1 text-sm text-slate-400">Market stream refresh cadence</div>
              </Card>
              <Card className="p-4">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Audience</div>
                <div className="mt-2 text-2xl font-semibold text-white">100k+</div>
                <div className="mt-1 text-sm text-slate-400">Scalable workspace-ready architecture</div>
              </Card>
              <Card className="p-4">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Delivery</div>
                <div className="mt-2 flex items-center gap-2 text-2xl font-semibold text-white">
                  <BellRing size={20} className="text-cyan-300" />
                  Instant
                </div>
                <div className="mt-1 text-sm text-slate-400">Socket, push, and in-app alerts</div>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <LiveTicker />
            <SignalCard signal={demoSignals[0]} />
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {featureCards.map(({ title, copy, icon: Icon }) => (
          <Card key={title}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
              <Icon size={20} />
            </div>
            <div className="mt-5 text-xl font-semibold text-white">{title}</div>
            <p className="mt-2 text-sm leading-6 text-slate-400">{copy}</p>
          </Card>
        ))}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Signal Experience</div>
          <div className="mt-3 text-2xl font-semibold text-white">Professional cards inspired by TradingView and Binance</div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Compact layouts, confidence meters, TP stacks, premium gating, glow effects, live price context, and mobile-safe
            interactions help traders react quickly without UI clutter.
          </p>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Included Workspaces</div>
          <div className="mt-3 text-2xl font-semibold text-white">User app, admin dashboard, realtime backend, and Docker deploy</div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            The generated stack includes Express APIs, Prisma PostgreSQL schema, Socket.IO events, subscription hooks, support chat,
            journaling, analytics, Nginx proxying, and production-ready environment templates.
          </p>
        </Card>
      </section>
    </main>
  );
}

