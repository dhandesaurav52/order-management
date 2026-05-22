"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, user } = useApp();
  const [email, setEmail] = useState("admin@signalxpro.com");
  const [password, setPassword] = useState("Admin@12345");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("verify");
    if (!token) return;

    apiFetch("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    })
      .then(() => setVerifyMessage("Email verified successfully. You can log in now."))
      .catch((err) => setVerifyMessage(err instanceof Error ? err.message : "Verification failed."));
  }, [searchParams]);

  useEffect(() => {
    if (!user) return;
    router.push(user.role === "ADMIN" ? "/admin" : "/dashboard");
  }, [router, user]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <Card className="w-full">
        <div className="text-xs uppercase tracking-[0.28em] text-slate-500">SignalX Pro</div>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold text-white">Log in to your desk</h1>
        <p className="mt-2 text-sm text-slate-400">Use the seeded admin account or create a trader account from signup.</p>
        {verifyMessage ? <div className="mt-4 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-sm text-cyan-100">{verifyMessage}</div> : null}
        <form className="mt-6 space-y-3" onSubmit={handleSubmit}>
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" />
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
          />
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </Button>
        </form>
        <div className="mt-5 flex items-center justify-between text-sm text-slate-400">
          <Link href="/signup" className="hover:text-white">
            Create account
          </Link>
          <Link href="/forgot-password" className="hover:text-white">
            Forgot password
          </Link>
        </div>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10" />}>
      <LoginPageContent />
    </Suspense>
  );
}
