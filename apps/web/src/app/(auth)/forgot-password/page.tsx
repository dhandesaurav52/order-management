"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

function ForgotPasswordPageContent() {
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token"), [searchParams]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage("If the email exists, a reset link has been sent.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to submit reset request.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setLoading(true);
    setMessage(null);

    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setMessage("Password updated. You can return to login now.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <Card className="w-full">
        <div className="text-xs uppercase tracking-[0.28em] text-slate-500">
          {token ? "Reset Password" : "Forgot Password"}
        </div>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold text-white">
          {token ? "Set a new password" : "Send yourself a recovery link"}
        </h1>
        <form className="mt-6 space-y-3" onSubmit={token ? handleReset : handleRequest}>
          {token ? (
            <Input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          ) : (
            <Input type="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} />
          )}
          {message ? <p className="text-sm text-slate-300">{message}</p> : null}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Please wait..." : token ? "Reset password" : "Send reset link"}
          </Button>
        </form>
      </Card>
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10" />}>
      <ForgotPasswordPageContent />
    </Suspense>
  );
}
