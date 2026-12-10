// Chat Publik Eksklusif — hanya pemilik border eksklusif + owner yang bisa kirim.
// Pesan tampil gaya banner ungu, cuma lewat (tidak bisa dibalas), dengan jejak
// ungu yang tertinggal sebentar lalu hilang. Polling tiap 5 detik.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import BorderAvatar from "@/components/BorderAvatar";
import { authedFetch } from "@/lib/auth-fetch";

type ChatMsg = { id: string; name: string; message: string; is_owner: boolean; avatar_url: string | null; hasBorder: boolean; border_key?: string | null; created_at: string };
type BorderState = { loggedIn: boolean; isOwner: boolean; hasBorder: boolean; purchases: number; required: number; canClaim: boolean };

export default function PublicChatPanel() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [border, setBorder] = useState<BorderState | null>(null);
  const [loadError, setLoadError] = useState("");
  const [ghost, setGhost] = useState("");
  const [ghostOn, setGhostOn] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState("");
  const prevNewest = useRef("");
  const ghostTimer = useRef<number | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch("/api/public-chat");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat chat.");
      const list = (body.messages ?? []) as ChatMsg[];
      // Jejak ungu: pesan terbaru yang lama tertinggal sebentar lalu hilang.
      if (list.length > 0) {
        const newest = list[list.length - 1];
        if (prevNewest.current && newest.id !== prevNewest.current) {
          const old = messages.find((m) => m.id === prevNewest.current);
          if (old) {
            setGhost(`${old.name}: ${old.message}`);
            setGhostOn(true);
            if (ghostTimer.current) window.clearTimeout(ghostTimer.current);
            ghostTimer.current = window.setTimeout(() => setGhostOn(false), 2600);
          }
        }
        prevNewest.current = newest.id;
      }
      setMessages(list);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat chat.");
    }
  }, [messages]);

  const loadBorder = useCallback(async () => {
    try {
      const res = await authedFetch("/api/border");
      const body = await res.json().catch(() => null);
      if (res.ok) setBorder(body as BorderState);
    } catch {}
  }, []);

  useEffect(() => {
    loadMessages();
    loadBorder();
    const t = window.setInterval(loadMessages, 5000);
    return () => {
      window.clearInterval(t);
      if (ghostTimer.current) window.clearTimeout(ghostTimer.current);
    };
  }, [loadMessages, loadBorder]);

  const handleSend = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!text.trim()) return;
      setSendMsg("");
      setSending(true);
      try {
        const res = await authedFetch("/api/public-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text.trim() }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim pesan.");
        setText("");
        await loadMessages();
      } catch (err) {
        setSendMsg(err instanceof Error ? err.message : "Gagal mengirim pesan.");
      } finally {
        setSending(false);
      }
    },
    [text, loadMessages]
  );

  const canSend = !!border?.loggedIn && (border.hasBorder || border.isOwner);

  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <span className="pill">CHAT PUBLIK</span>
        <h1 style={{ fontSize: 30, margin: "9px 0 4px" }}>Chat Publik Eksklusif</h1>
        <p style={{ margin: "0 0 16px", color: "#6b4a45" }}>
          Obrolan khusus pemilik border avatar eksklusif dan owner. Pesan cuma lewat — tidak bisa dibalas, jejak ungunya tertinggal sebentar lalu hilang. Riwayat pesan otomatis terhapus setelah 3 jam.
        </p>

        {loadError ? (
          <div className="card" style={{ padding: 16 }}>
            <p style={{ margin: 0 }}>{loadError}</p>
            <button className="btn" type="button" onClick={loadMessages} style={{ marginTop: 12 }}>Coba lagi</button>
          </div>
        ) : messages.length === 0 ? (
          <div className="card" style={{ padding: 16, marginBottom: 12 }}>
            <p style={{ margin: 0 }}>Belum ada pesan. Jadilah yang pertama chat di sini!</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
            {messages.map((m) => (
              <div key={m.id} className="public-chat-msg">
                <div style={{ display: "flex", gap: 10, alignItems: "center", padding: 12 }}>
                  <BorderAvatar
                    src={m.avatar_url}
                    name={m.name}
                    size={40}
                    borderKey={m.border_key ?? (m.hasBorder ? "eksklusif" : null)}
                    embers={(m.border_key ?? (m.hasBorder ? "eksklusif" : null)) === "eksklusif"}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#ffd700" }}>
                      {m.name} {m.is_owner ? <span style={{ color: "#fff", background: "#DE4A5B", borderRadius: 999, padding: "1px 7px", fontSize: 11 }}>★ OWNER</span> : null}
                    </div>
                    <div style={{ fontSize: 14, lineHeight: 1.5, color: "#fff", wordBreak: "break-word" }}>{m.message}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="public-chat-ghost" style={{ opacity: ghostOn ? 0.55 : 0 }}>{ghost}</div>

        <div className="card" style={{ padding: 16, marginTop: 8 }}>
          {!border?.loggedIn ? (
            <div>
              <p style={{ margin: "0 0 12px" }}>Login dulu untuk chat di sini.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <Link href="/login" className="btn">Masuk</Link>
                <Link href="/login" className="btn secondary">Daftar</Link>
              </div>
            </div>
          ) : !canSend ? (
            <div>
              <p style={{ margin: "0 0 8px" }}>
                Chat ini khusus pemilik border eksklusif. Kamu sudah {border.purchases}/{border.required} pembelian.
              </p>
              <Link href="/profil" className="btn">Lihat border di profil →</Link>
            </div>
          ) : (
            <form onSubmit={handleSend} style={{ display: "flex", gap: 8 }}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tulis pesanmu… (maks 200 karakter)"
                maxLength={200}
                style={{ flex: 1 }}
              />
              <button className="btn" type="submit" disabled={sending || !text.trim()}>
                {sending ? "…" : "Kirim"}
              </button>
            </form>
          )}
          {sendMsg ? <p style={{ margin: "10px 0 0", fontSize: 14 }}>{sendMsg}</p> : null}
        </div>
      </main>
    </>
  );
}
