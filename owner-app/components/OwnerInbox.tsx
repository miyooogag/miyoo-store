// Inbox chat owner: daftar percakapan pembeli + balas teks/foto.
// Dipakai di dashboard owner. Polling 10 detik untuk daftar & pesan.
// PERBAIKAN (Des 2026): kegagalan memuat daftar/pesan dulu ditelan diam-diam
// (catch {} tanpa status error), sehingga kalau sesi owner kedaluwarsa atau
// owner tidak dikenali, inbox hanya menampilkan "Belum ada percakapan" dan
// ruangan kosong — owner mengira chat "tidak bisa dibuka". Sekarang setiap
// kegagalan ditampilkan dengan tombol Coba lagi, ada peringatan bila sesi
// yang login bukan akun owner, dan ruangan otomatis di-scroll ke layar saat
// percakapan dipilih (di HP ruangan ada di bawah daftar).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { authedFetch } from "@/lib/auth-fetch";
import type { ChatMessage, Conversation } from "@/components/chat-types";

type ConvWithLast = Conversation & { last_message: { body: string | null; image_url: string | null; sender_role: string; created_at: string } | null };

export default function OwnerInbox() {
  const [convs, setConvs] = useState<ConvWithLast[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [convsError, setConvsError] = useState("");
  const [isOwnerSession, setIsOwnerSession] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgsError, setMsgsError] = useState("");
  const roomRef = useRef<HTMLDivElement | null>(null);

  const loadConvs = useCallback(async () => {
    setConvsError("");
    try {
      const res = await authedFetch("/api/chat/conversations");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setConvsError(`Gagal memuat daftar chat (kode ${res.status}). Coba muat ulang — kalau terus gagal, logout lalu login lagi sebagai owner.`);
        return;
      }
      if (Array.isArray(data?.conversations)) {
        setConvs(data.conversations);
        // API mengembalikan is_owner: false bila sesi yang login bukan owner.
        setIsOwnerSession(data?.is_owner !== false);
      } else {
        setConvsError("Respon server tidak dikenal. Coba muat ulang daftar chat.");
      }
    } catch {
      setConvsError("Gagal memuat daftar chat — periksa koneksi lalu coba lagi.");
    } finally {
      setLoadingConvs(false);
    }
  }, []);
  // Hapus riwayat chat: percakapan + semua pesan & fotonya.
  const deleteConv = async (id: string) => {
    if (!window.confirm("Hapus riwayat chat ini? Semua pesan dan foto di dalamnya ikut terhapus dan tidak bisa dikembalikan.")) return;
    try {
      const res = await authedFetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) { setConvsError("Gagal menghapus riwayat chat. Coba lagi ya."); return; }
      setConvs((prev) => prev.filter((c) => c.id !== id));
      if (selected === id) { setSelected(null); setMessages([]); }
    } catch {
      setConvsError("Gagal menghapus riwayat chat. Coba lagi ya.");
    }
  };
  const loadMessages = useCallback(async (id: string) => {
    setMsgsError("");
    setLoadingMsgs(true);
    try {
      const res = await authedFetch(`/api/chat/messages?conversation_id=${id}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMsgsError(
          res.status === 401 || res.status === 403
            ? "Chat ini tidak bisa dibuka — sesi login mungkin kedaluwarsa atau bukan akun owner. Coba logout lalu login lagi sebagai owner."
            : res.status === 404
              ? "Percakapan tidak ditemukan — mungkin sudah dihapus."
              : `Gagal memuat pesan (kode ${res.status}). Coba lagi.`,
        );
        return;
      }
      if (Array.isArray(data?.messages)) setMessages(data.messages);
    } catch {
      setMsgsError("Gagal memuat pesan — periksa koneksi lalu coba lagi.");
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    void loadConvs();
    const t = window.setInterval(loadConvs, 10000);
    return () => window.clearInterval(t);
  }, [loadConvs]);
  useEffect(() => {
    if (!selected) return;
    void loadMessages(selected);
    // Di HP ruangan ada di bawah daftar (satu kolom): gulung ke ruangan
    // supaya terlihat bahwa chat sudah terbuka.
    roomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const t = window.setInterval(() => void loadMessages(selected), 10000);
    return () => window.clearInterval(t);
  }, [selected, loadMessages]);

  async function send(payload: { body?: string; image_url?: string }) {
    if (!selected || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await authedFetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: selected, ...payload }),
      });
      if (!res.ok) throw new Error("Gagal mengirim balasan.");
      setText("");
      await loadMessages(selected);
      await loadConvs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim balasan.");
    } finally {
      setSending(false);
    }
  }
  async function sendImage(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const up = await authedFetch("/api/chat/upload", { method: "POST", body: form });
      const upData = await up.json().catch(() => null);
      if (!up.ok) throw new Error(upData?.error || "Gagal mengunggah foto.");
      await send({ image_url: upData.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim foto.");
    } finally {
      setUploading(false);
    }
  }

  const active = convs.find((c) => c.id === selected);
  // Sembunyikan percakapan kosong (tanpa pesan & tanpa pesanan) — dulu
  // halaman /chat membuat percakapan baru tiap kali dibuka, sehingga inbox
  // penuh dengan entri "Belum ada pesan". Percakapan berisi pesanan tetap
  // ditampilkan walau pesannya belum ada.
  const visibleConvs = convs.filter((c) => c.last_message || c.order_code);
  return (
    <section className="card" id="owner-chat" style={{ padding: 20, marginTop: 20 }}>
      <h2 style={{ marginTop: 0 }}>💬 Inbox Chat Pembeli {visibleConvs.length > 0 ? `(${visibleConvs.length})` : ""}</h2>
      {!isOwnerSession ? (
        <p role="alert" style={{ background: "#FEF3C7", border: "2px solid #D97706", color: "#92400E", padding: "0.6rem", borderRadius: 10 }}>
          Kamu login sebagai akun biasa, bukan akun owner — jadi daftar chat kosong. Logout lalu login lagi dengan email owner.
        </p>
      ) : null}
      {loadingConvs ? (
        <p>Memuat daftar chat…</p>
      ) : convsError ? (
        <div>
          <p role="alert" style={{ background: "#FEF2F2", color: "#B91C1C", padding: "0.6rem", borderRadius: 10 }}>{convsError}</p>
          <button type="button" className="btn" onClick={() => { setLoadingConvs(true); void loadConvs(); }}>Coba lagi</button>
        </div>
      ) : visibleConvs.length === 0 ? (
        <p>Belum ada percakapan. Pembeli yang chat dari produk/pesanan akan muncul di sini.</p>
      ) : (
        <div className="owner-inbox">
          <ul className="owner-inbox-list">
            {visibleConvs.map((c) => (
              <li key={c.id} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button type="button" className={selected === c.id ? "active" : ""} onClick={() => setSelected(c.id)} style={{ flex: 1 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {c.buyer_avatar ? (
                      <img src={c.buyer_avatar} alt="" aria-hidden style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", border: "2px solid #E2E8F0" }} />
                    ) : (
                      <span style={{ width: 28, height: 28, borderRadius: "50%", background: "#E2E8F0", color: "#8a4b5c", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13 }}>{(c.buyer_name ?? "P")[0]?.toUpperCase()}</span>
                    )}
                    <strong>{c.buyer_name ?? "Pembeli"}</strong>
                  </span>
                  <span>{c.order_code ? ` · ${c.order_code}` : ""}</span>
                  <span className="owner-inbox-preview">
                    {c.last_message ? (c.last_message.image_url ? "📷 Foto" : (c.last_message.body ?? "").slice(0, 60)) : "Belum ada pesan"}
                  </span>
                </button>
                <button type="button" className="btn secondary" title="Hapus riwayat chat ini" aria-label={`Hapus riwayat chat ${c.buyer_name ?? ""}`} onClick={() => void deleteConv(c.id)} style={{ padding: "6px 9px" }}>🗑</button>
              </li>
            ))}
          </ul>
          <div className="owner-inbox-room" ref={roomRef}>
            {active ? (
              <>
                <p style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  {active.buyer_avatar ? (
                    <img src={active.buyer_avatar} alt="" aria-hidden style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover", border: "2px solid #E2E8F0" }} />
                  ) : (
                    <span style={{ width: 30, height: 30, borderRadius: "50%", background: "#E2E8F0", color: "#8a4b5c", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{(active.buyer_name ?? "P")[0]?.toUpperCase()}</span>
                  )}
                  <span><strong>{active.buyer_name ?? "Pembeli"}</strong>{active.order_code ? ` · Pesanan ${active.order_code}` : ""}</span>
                </p>
                {loadingMsgs ? (
                  <p>Memuat pesan…</p>
                ) : msgsError ? (
                  <div>
                    <p role="alert" style={{ background: "#FEF2F2", color: "#B91C1C", padding: "0.6rem", borderRadius: 10 }}>{msgsError}</p>
                    <button type="button" className="btn secondary" onClick={() => void loadMessages(active.id)}>Muat ulang pesan</button>
                  </div>
                ) : (
                  <div className="chat-messages" style={{ maxHeight: 320 }}>
                    {messages.map((m) => (
                      <div key={m.id} className={`chat-bubble ${m.sender_role === "owner" ? "buyer" : "owner"}`}>
                        <span className="chat-sender">{m.sender_role === "owner" ? "Kamu (Owner)" : active.buyer_name ?? "Pembeli"}</span>
                        {m.image_url ? (
                          <a href={m.image_url} target="_blank" rel="noreferrer"><img src={m.image_url} alt="Foto di chat" className="chat-photo" /></a>
                        ) : null}
                        {m.body ? <span className="chat-body">{m.body}</span> : null}
                        <span className="chat-time">{new Date(m.created_at).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</span>
                      </div>
                    ))}
                  </div>
                )}
                {error ? <p role="alert" style={{ background: "#FEF2F2", color: "#B91C1C", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
                <form
                  onSubmit={(e) => { e.preventDefault(); if (text.trim()) void send({ body: text.trim() }); }}
                  className="chat-form"
                >
                  <label className="chat-photo-btn" title="Kirim foto">📷
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void sendImage(f); e.target.value = ""; }} />
                  </label>
                  <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Balas pembeli…" maxLength={2000} />
                  <button className="btn btn-red" type="submit" disabled={sending || uploading}>{uploading ? "Mengunggah…" : "Kirim"}</button>
                </form>
                <p style={{ fontSize: 12, color: "#64748B" }}>Balasanmu otomatis memberi notifikasi “Balasan dari owner” ke pembeli.</p>
              </>
            ) : (
              <p>Pilih percakapan di kiri untuk membalas.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
