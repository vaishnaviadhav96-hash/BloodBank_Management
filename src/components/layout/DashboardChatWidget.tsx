"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Loader2, Send, X } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  time: string;
}

interface DashboardChatWidgetProps {
  roleLabel: string;
}

function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function DashboardChatWidget({ roleLabel }: DashboardChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "assistant",
      text: `Hello! Welcome to VitalDrop AI Support (${roleLabel}). How can I help you today?`,
      time: getCurrentTime(),
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, isSending]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
      time: getCurrentTime(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      let accessToken: string | null = null;
      try {
        const supabase = getSupabaseClient();
        const { data: sessionData } = await supabase.auth.getSession();
        accessToken = sessionData.session?.access_token ?? null;
      } catch {
        // Proceed without token if session lookup fails; server still enforces RLS
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          roleLabel,
          messages: nextMessages.map((m) => ({
            role: m.sender,
            content: m.text,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to get a response.");
      }

      const replyMsg: ChatMessage = {
        id: `bot-${Date.now() + 1}`,
        sender: "assistant",
        text: data.reply || "Sorry, I could not generate a response right now.",
        time: getCurrentTime(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now() + 1}`,
        sender: "assistant",
        text: "Sorry, I'm having trouble connecting right now. Please try again.",
        time: getCurrentTime(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="VitalDrop AI Chat"
          className="fixed bottom-24 right-5 z-40 flex h-[420px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#C62828] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 overflow-hidden rounded-full bg-white p-0.5 shadow-sm">
                <Image
                  src="/images/chat-icon.png"
                  alt="VitalDrop Chat"
                  width={36}
                  height={36}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">VitalDrop Chat</p>
                <p className="text-[11px] text-red-100">{roleLabel}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-lg p-1 text-white/90 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.sender === "user" ? "flex justify-end" : "flex justify-start"
                }
              >
                <div
                  className={
                    msg.sender === "user"
                      ? "max-w-[82%] rounded-2xl rounded-br-sm bg-[#C62828] px-3.5 py-2 text-xs text-white shadow-sm"
                      : "max-w-[82%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs text-[#1E293B] shadow-sm"
                  }
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  <span
                    className={
                      msg.sender === "user"
                        ? "mt-1 block text-right text-[10px] text-red-100"
                        : "mt-1 block text-[10px] text-slate-400"
                    }
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500 shadow-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C62828]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isSending}
              placeholder="Type your message..."
              className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#1E293B] placeholder:text-slate-400 focus:border-[#C62828] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C62828] text-white transition-colors hover:bg-[#B71C1C] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close support chat" : "Open support chat"}
        aria-expanded={open}
        title="Chat"
        className="fixed bottom-5 right-5 z-40 h-14 w-14 overflow-hidden rounded-full bg-white shadow-lg transition-transform duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#C62828] focus:ring-offset-2 cursor-pointer"
      >
        <Image
          src="/images/chat-icon.png"
          alt="Chat"
          width={56}
          height={56}
          className="h-full w-full rounded-full object-cover"
        />
      </button>
    </>
  );
}
