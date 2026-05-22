import Link from "next/link";
import { CreditCard, LayoutDashboard, LifeBuoy, NotebookPen, Signal } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

const mobileLinks = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Home" },
  { href: "/signals", icon: Signal, label: "Signals" },
  { href: "/journal", icon: NotebookPen, label: "Journal" },
  { href: "/support", icon: LifeBuoy, label: "Support" },
  { href: "/pricing", icon: CreditCard, label: "Plans" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar />
        <main className="px-4 pb-28 pt-5 sm:px-6 lg:px-8">{children}</main>
        <div className="fixed bottom-4 left-1/2 z-30 flex w-[calc(100%-24px)] -translate-x-1/2 items-center justify-between rounded-[28px] border border-white/10 bg-[rgba(7,17,28,0.9)] px-2 py-2 shadow-glass backdrop-blur-xl lg:hidden">
          {mobileLinks.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className="flex min-w-[58px] flex-col items-center gap-1 rounded-2xl px-3 py-2 text-[11px] text-slate-300"
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

