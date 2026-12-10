// Ticker Chat Publik di beranda — pesan terbaru muncul dengan efek ketik
// huruf per huruf, diam beberapa detik, lalu hilang. Polling tiap 5 detik.
// Pesan lama tidak diketik ulang saat halaman baru dibuka (hanya yang segar).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import BorderAvatar from "@/components/BorderAvatar";

type ChatMsg = { id: string; name: string; message: string; is_owner: boolean; avatar_url: string | null; hasBorder: boolean; border_key?: string | null; created_at: string };

const HOLD_MS = 4000; // diam setelah selesai mengetik
const FADE_MS = 1000;
const FRESH_MS = 60_000; // pesan dianggap segar kalau umurnya di bawah ini

export default function PublicChatTicker() {
  const [msg, setMsg] = useState<ChatMsg | null>(null);
  const [typed, setTyped] = useState(0);
  const [visible, setVisible] = useState(false);
  const seenId = useRef<string | null>(null);
  const started = useRef(false);
  const timers = useRef<number[]>([]);
  const typeTimer = useRef<number | null>(null);
  const typedRef = useRef(0);

  const clearAll = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (typeTimer.current !== null) window.clearInterval(typeTimer.current);
    typeTimer.current = null;
  }, []);

  const show = useCallback(
    (m: ChatMsg) => {
      clearAll();
      typedRef.current = 0;
      setMsg(m);
      setTyped(0);
      setVisible(true);
      typeTimer.current = window.setInterval(() => {
        typedRef.current += 1;
        setTyped(typedRef.current);
        if (typedRef.current >= m.message.length && typeTimer.current !== null) {
          window.clearInterval(typeTimer.current);
          typeTimer.current = null;
        }
      }, 30);
      const total = m.message.length * 30 + HOLD_MS;
      timers.current.push(window.setTimeout(() => setVisible(false), total));
      timers.current.push(window.setTimeout(() => setMsg(null), total + FADE_MS));
    },
    [clearAll]
  );

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/public-chat");
      if (!res.ok) return;
      const body = await res.json().catch(() => null);
      const list = (body?.messages ?? []) as ChatMsg[];
      if (list.length === 0) {
        seenId.current = null;
        return;
      }
      const newest = list[list.length - 1];
      if (!started.current) {
        started.current = true;
        seenId.current = newest.id;
        // Saat halaman baru dibuka, ketik hanya pesan yang masih segar.
        if (Date.now() - new Date(newest.created_at).getTime() < FRESH_MS) show(newest);
        return;
      }
      if (newest.id !== seenId.current) {
        seenId.current = newest.id;
        show(newest);
      }
    } catch {}
  }, [show]);

  useEffect(() => {
    poll();
    const t = window.setInterval(poll, 5000);
    return () => {
      window.clearInterval(t);
      clearAll();
    };
  }, [poll, clearAll]);

  return (
    <section className="container" style={{ padding: "8px 0 4px" }} aria-live="polite">
      {msg ? (
        <Link href="/chat-publik" style={{ textDecoration: "none", display: "block" }}>
          <div className="public-chat-msg" style={{ opacity: visible ? 1 : 0, transition: `opacity ${FADE_MS}ms ease` }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", padding: 12 }}>
              <BorderAvatar
                src={msg.avatar_url}
                name={msg.name}
                size={40}
                borderKey={msg.border_key ?? (msg.hasBorder ? "eksklusif" : null)}
                embers={(msg.border_key ?? (msg.hasBorder ? "eksklusif" : null)) === "eksklusif"}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#ffd700" }}>
                  {msg.name}{" "}
                  {msg.is_owner ? (
                    <span style={{ color: "#fff", background: "#DE4A5B", borderRadius: 999, padding: "1px 7px", fontSize: 11 }}>★ OWNER</span>
                  ) : null}
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.5, color: "#fff", wordBreak: "break-word" }}>
                  {msg.message.slice(0, typed)}
                  <span className="mascot-pria-caret" aria-hidden />
                </div>
              </div>
            </div>
          </div>
        </Link>
      ) : (
        <Link
          href="/chat-publik"
          style={{
            display: "block",
            background: "rgba(107,33,168,.08)",
            color: "#6b21a8",
            textDecoration: "none",
            borderRadius: 14,
            padding: "10px 14px",
            fontSize: 14,
            border: "1px dashed #c084fc",
          }}
        >
          💬 Chat Publik — belum ada pesan baru. Kirim di Chat Publik →
        </Link>
      )}
    </section>
  );
}
