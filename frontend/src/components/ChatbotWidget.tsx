"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bot, Send, Sparkles, User, X, MessageSquare } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model?: string;
}

interface ChatbotWidgetProps {
  accessToken: string;
  userName: string;
  userRole: string;
  inline?: boolean;
}

const QUICK_PROMPTS = [
  "Tampilkan evaluasi progres target tabungan saya",
  "Analisis keseimbangan pemasukan dan pengeluaran bulan ini",
  "Berikan rekomendasi strategi menabung yang terukur",
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function ChatbotWidget({
  accessToken,
  userName,
  userRole,
  inline = false,
}: ChatbotWidgetProps) {
  const [open, setOpen] = useState(inline);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: `Selamat datang, ${userName}. Saya Asisten Keuangan Savers yang terintegrasi dengan OpenRouter.ai. Silakan ajukan pertanyaan mengenai progres target tabungan, evaluasi arus kas bulanan, atau strategi pengelolaan anggaran Anda.`,
      provider: "system",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendChat(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const historyPayload = messages
      .filter((m) => m.provider !== "system")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/gateway/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: json.message || "Permintaan ke Asisten Keuangan Savers tidak dapat diproses.",
            provider: "error",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: json.data.reply,
            provider: json.data.provider,
            model: json.data.model,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Koneksi ke layanan Gateway atau Backend terputus. Silakan coba kembali.",
          provider: "error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const chatCard = (
    <div
      className={
        inline
          ? "flex flex-col h-[600px] bg-white rounded-2xl border border-slate-200 overflow-hidden"
          : "fixed bottom-6 right-6 z-50 w-[390px] max-w-[calc(100vw-2rem)] h-[550px] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
      }
    >
      <div className="flex items-center justify-between px-4 py-3.5 bg-emerald-800 text-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold leading-tight">Asisten Keuangan Savers</h3>
            <p className="text-[11px] text-emerald-200">
              OpenRouter.ai · Peran {userRole}
            </p>
          </div>
        </div>
        {!inline && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-emerald-700 transition cursor-pointer"
            aria-label="Tutup jendela asisten AI"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/70">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
                msg.role === "user"
                  ? "bg-emerald-700 text-white rounded-br-sm"
                  : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
              }`}
            >
              {renderFormattedText(msg.content)}
              {msg.provider && msg.provider !== "system" && msg.provider !== "error" && (
                <div className="mt-2 pt-1.5 border-t border-slate-100 text-[10px] text-slate-400">
                  {msg.provider === "openrouter"
                    ? `Sumber: OpenRouter (${msg.model})`
                    : "Mode Asisten Lokal"}
                </div>
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pl-9">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            Asisten sedang menganalisis ringkasan keuangan Anda...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="px-3.5 pt-2.5 pb-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendChat(q)}
            disabled={loading}
            className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 whitespace-nowrap transition border border-emerald-200/70 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendChat(input);
        }}
        className="p-3 bg-white flex items-center gap-2"
      >
        <input
          type="text"
          aria-label="Pertanyaan untuk Asisten Keuangan Savers"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pertanyaan finansial Anda..."
          className="flex-1 text-sm px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 transition cursor-pointer"
          aria-label="Kirim pertanyaan"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );

  if (inline) return chatCard;

  return (
    <>
      {open ? (
        chatCard
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-700 text-white shadow-lg hover:bg-emerald-800 transition font-medium text-sm cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          Asisten Keuangan AI
        </button>
      )}
    </>
  );
}
