"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SupportedLocale } from "@signalx-pro/shared";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function SignupPage() {
  const router = useRouter();
  const { register } = useApp();
  const [form, setForm] = useState<{
    fullName: string;
    email: string;
    password: string;
    locale: SupportedLocale;
    timezone: string;
    referralCode: string;
  }>({
    fullName: "",
    email: "",
    password: "",
    locale: "en",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    referralCode: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        locale: form.locale,
        timezone: form.timezone,
        referralCode: form.referralCode || undefined,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-4 py-10">
      <Card className="w-full">
        <div className="text-xs uppercase tracking-[0.28em] text-slate-500">New Trader</div>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold text-white">Create your SignalX Pro account</h1>
        <form className="mt-6 grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
          <Input
            className="md:col-span-2"
            placeholder="Full name"
            value={form.fullName}
            onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
          />
          <Input
            className="md:col-span-2"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          />
          <Input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
          />
          <Input
            placeholder="Referral code (optional)"
            value={form.referralCode}
            onChange={(event) => setForm((current) => ({ ...current, referralCode: event.target.value }))}
          />
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={form.locale}
            onChange={(event) => setForm((current) => ({ ...current, locale: event.target.value as SupportedLocale }))}
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="ar">Arabic</option>
          </select>
          <Input
            placeholder="Timezone"
            value={form.timezone}
            onChange={(event) => setForm((current) => ({ ...current, timezone: event.target.value }))}
          />
          {error ? <p className="text-sm text-rose-300 md:col-span-2">{error}</p> : null}
          <Button type="submit" className="md:col-span-2" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>
        <div className="mt-5 text-sm text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-cyan-200 hover:text-cyan-100">
            Log in
          </Link>
        </div>
      </Card>
    </main>
  );
}
