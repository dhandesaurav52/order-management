"use client";

import { useEffect, useState } from "react";
import type { ChatThreadSummary } from "@signalx-pro/shared";
import { MessageSquarePlus } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { formatRelative } from "@/lib/utils";

type Message = {
  id: string;
  message: string;
  createdAt: string;
  senderType: "USER" | "ADMIN" | "SYSTEM";
  sender?: { fullName: string };
};

export default function SupportPage() {
  const { token } = useApp();
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [subject, setSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [reply, setReply] = useState("");

  function loadThreads() {
    if (!token) return;
    apiFetch<ChatThreadSummary[]>("/chat/threads", { token }).then((data) => {
      setThreads(data);
      setSelectedThread((current) => current ?? data[0]?.id ?? null);
    });
  }

  function loadMessages(threadId: string) {
    if (!token) return;
    apiFetch<Message[]>(`/chat/threads/${threadId}/messages`, { token }).then(setMessages);
  }

  useEffect(() => {
    loadThreads();
  }, [token]);

  useEffect(() => {
    if (!selectedThread) return;
    loadMessages(selectedThread);
  }, [selectedThread, token]);

  async function createThread(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    await apiFetch("/chat/threads", {
      method: "POST",
      token,
      body: JSON.stringify({ subject, message: ticketMessage }),
    });
    setSubject("");
    setTicketMessage("");
    loadThreads();
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedThread || !reply) return;

    await apiFetch(`/chat/threads/${selectedThread}/messages`, {
      method: "POST",
      token,
      body: JSON.stringify({ message: reply }),
    });
    setReply("");
    loadMessages(selectedThread);
    loadThreads();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
      <Card>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
          <MessageSquarePlus size={14} />
          Open Ticket
        </div>
        <form className="mt-4 grid gap-3" onSubmit={createThread}>
          <Input placeholder="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} />
          <Textarea placeholder="How can we help?" value={ticketMessage} onChange={(event) => setTicketMessage(event.target.value)} />
          <Button type="submit">Create Support Thread</Button>
        </form>
        <div className="mt-6 text-xs uppercase tracking-[0.28em] text-slate-500">Your Threads</div>
        <div className="mt-3 space-y-2">
          {threads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => setSelectedThread(thread.id)}
              className={`w-full rounded-2xl border p-3 text-left ${
                selectedThread === thread.id ? "border-cyan-400/20 bg-cyan-400/10" : "border-white/10 bg-white/5"
              }`}
            >
              <div className="font-medium text-white">{thread.subject}</div>
              <div className="mt-1 text-sm text-slate-400">
                {thread.status} • {formatRelative(thread.updatedAt)}
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Conversation</div>
        <div className="mt-4 space-y-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[85%] rounded-2xl border px-4 py-3 ${
                message.senderType === "USER"
                  ? "ml-auto border-cyan-400/20 bg-cyan-400/10"
                  : "border-white/10 bg-white/5"
              }`}
            >
              <div className="text-sm text-slate-200">{message.message}</div>
              <div className="mt-2 text-xs text-slate-500">{formatRelative(message.createdAt)}</div>
            </div>
          ))}
        </div>
        <form className="mt-4 flex gap-3" onSubmit={sendReply}>
          <Input placeholder="Reply to this thread" value={reply} onChange={(event) => setReply(event.target.value)} />
          <Button type="submit">Send</Button>
        </form>
      </Card>
    </div>
  );
}

