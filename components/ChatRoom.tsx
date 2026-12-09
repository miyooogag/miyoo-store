// Ruang chat pembeli (dipakai /chat dan /chat/[id]).
// - Kirim teks + foto (input file kamera/galeri -> /api/chat/upload ->
//   tampil sebagai gambar di dalam bubble).
// - Polling 10 detik + percobaan realtime postgres_changes (fallback polling).
// - Tamu bisa chat tanpa login (guest_id); pembeli login terikat user_id.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";
import { supabaseBrowser } from "@/lib/supabase-browser";
import VerifiedBadge from "@/components/VerifiedBadge";

export type ChatMessage = { id: string; conversation_id: string; sender_role: "buyer" | "owner"; body: string | null; image_url: string | null; created_at: string };
export type Conversation = { id: string; buyer_id: string | null; guest_id: string | null; buyer_name: string | null; buyer_avatar?: string | null; order_code: string | null; created_at: string; updated_at: string };

export default function ChatRoom({ conversationId, orderCode, productSlug, onConversationDeleted }: { conversationId: string | null; orderCode?: string; productSlug?: string; onConversationDeleted?: (id: string) => void }) {
  const [conv, setConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [userName, setUserName] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const convIdRef = useRef<string | null>(conversationId);

  const load = useCallback(async (id: string) => {
    try {
      const guestId = getGuestId();
      const res = await authedFetch(`/api/chat/messages?conversation_id=${id}&guest_id=${encodeURIComponent(guestId)}`);
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.messages)) {
        setMessages(data.messages);
        setConv(data.conversation ?? null);
      }
    } catch {}
  }, []);

  // Buat percakapan hanya saat pembeli benar-benar mengirim pesan pertama
  // (sebelumnya: dibuat otomatis tiap kali halaman /chat dibuka, sehingga
  // inbox owner penuh percakapan kosong tanpa pesan).
  const ensureConv = useCallback(async (): Promise<string | null> => {
    if (convIdRef.current) return convIdRef.current;
    const guestId = getGuestId();
    const { data } = await supabaseBrowser.auth.getUser();
    const name = (data.user?.user_metadata?.display_name as string) || data.user?.email?.split("@")[0] || "";
    const res = await authedFetch("/api/chat/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ buyer_name: name || undefined, order_code: orderCode, product_slug: productSlug, guest_id: guestId }),
    });
    const d = await res.json().catch(() => null);
    if (res.ok && d?.id) {
      convIdRef.current = d.id;
      window.history.replaceState(null, "", `/chat/${d.id}`);
      return d.id as string;
    }
    return null;
  }, [orderCode, productSlug]);

  // Buat/ambil percakapan bila belum ada id-nya.
  useEffect(() => {
    let cancelled = false;
    async function ensure() {
      if (conversationId) {
        convIdRef.current = conversationId;
        await load(conversationId);
        return;
      }
      const { data } = await supabaseBrowser.auth.getUser();
      const name = (data.user?.user_metadata?.display_name as string) || data.user?.email?.split("@")[0] || "";
      if (!cancelled) setUserName(name);
      // Chat polos (tanpa pesanan/produk): jangan buat percakapan dulu —
      // baru dibuat saat pesan pertama dikirim (ensureConv).
      if (!orderCode && !productSlug) return;
      const id = await ensureConv();
      if (!cancelled && id) await load(id);
    }
    void ensure();
    return () => { cancelled = true; };
  }, [conversationId, orderCode, productSlug, load, ensureConv]);

  // Polling 10 detik + realtime best-effort.
  useEffect(() => {
    const id = convIdRef.current;
    if (!id) return;
    const t = window.setInterval(() => void load(id), 10000);
    let channel: ReturnType<typeof supabaseBrowser.channel> | null = null;
    try {
      channel = supabaseBrowser
        .channel(`miyoo-chat-${id}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `conversation_id=eq.${id}` }, () => void load(id))
        .subscribe();
    } catch {}
    return () => {
      window.clearInterval(t);
      if (channel) void supabaseBrowser.removeChannel(channel);
    };
  }, [conv, load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function sendImage(file: File) {
    setUploading(true);
    setError("");
    try {
      const id = await ensureConv();
      if (!id) throw new Error("Gagal membuka percakapan.");
      const form = new FormData();
      form.append("file", file);
      const up = await authedFetch("/api/chat/upload", { method: "POST", body: form });
      const upData = await up.json().catch(() => null);
      if (!up.ok) throw new Error(upData?.error || "Gagal mengunggah foto.");
      const res = await authedFetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: id, image_url: upData.url, guest_id: getGuestId() }),
      });
      if (!res.ok) throw new Error("Gagal mengirim foto.");
      await load(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim foto.");
    } finally {
      setUploading(false);
    }
  }

  async function sendText(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      const id = await ensureConv();
      if (!id) throw new Error("Gagal membuka percakapan.");
      const res = await authedFetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: id, body, guest_id: getGuestId() }),
      });
      if (!res.ok) throw new Error("Gagal mengirim pesan.");
      setText("");
      await load(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesan.");
    } finally {
      setSending(false);
    }
  }

  // Hapus riwayat chat ini (percakapan + semua pesan & fotonya).
  const deleteHistory = async () => {
    const id = convIdRef.current;
    if (!id) return;
    if (!window.confirm("Hapus riwayat chat ini? Semua pesan dan foto di dalamnya ikut terhapus dan tidak bisa dikembalikan.")) return;
    try {
      const res = await authedFetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) { setError("Gagal menghapus riwayat chat. Coba lagi ya."); return; }
      setMessages([]);
      setConv(null);
      convIdRef.current = null;
      onConversationDeleted?.(id);
    } catch {
      setError("Gagal menghapus riwayat chat. Coba lagi ya.");
    }
  };

  return (
    <div className="chat-room">
      <div className="chat-room-head">
        <div>
          <strong>Chat dengan Owner<VerifiedBadge size={15} /></strong>
          <p style={{ margin: 0, fontSize: 12, color: "#8a6a72" }}>
            {conv?.order_code ? `Pesanan ${conv.order_code} · ` : ""}Balasan owner masuk di sini &amp; di notifikasi 🔔
          </p>
        </div>
        {conv ? (
          <button type="button" className="btn secondary" style={{ marginLeft: "auto", padding: "6px 10px", fontSize: 13, whiteSpace: "nowrap" }} onClick={() => void deleteHistory()} title="Hapus riwayat chat ini">🗑 Hapus riwayat</button>
        ) : null}
      </div>
      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 ? (
          <p style={{ textAlign: "center", color: "#8a6a72", fontSize: 13 }}>
            Halo! Tanya apa saja tentang produk atau pesananmu di sini. Bisa kirim foto juga 📷
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`chat-bubble ${m.sender_role === "owner" ? "owner" : "buyer"}`}>
              <span className="chat-sender">{m.sender_role === "owner" ? <>Owner MIYOO<VerifiedBadge size={13} /></> : "Kamu"}</span>
              {m.image_url ? (
                <a href={m.image_url} target="_blank" rel="noreferrer">
                  <img src={m.image_url} alt="Foto yang dikirim di chat" className="chat-photo" />
                </a>
              ) : null}
              {m.body ? <span className="chat-body">{m.body}</span> : null}
              <span className="chat-time">{new Date(m.created_at).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
      {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10, margin: "8px 0" }}>{error}</p> : null}
      <form onSubmit={sendText} className="chat-form">
        <label className="chat-photo-btn" title="Kirim foto">
          📷
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void sendImage(f);
              e.target.value = "";
            }}
          />
        </label>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tulis pesan…" maxLength={2000} />
        <button className="btn btn-red" type="submit" disabled={sending || uploading}>{uploading ? "Mengunggah…" : sending ? "Mengirim…" : "Kirim"}</button>
      </form>
      <p style={{ fontSize: 12, color: "#987f87", margin: "8px 0 0" }}>Foto maks 5 MB. {userName ? `Masuk sebagai ${userName}. ` : "Kamu chat sebagai tamu — pesanan & chat tersimpan di perangkat ini."}</p>
    </div>
  );
}
