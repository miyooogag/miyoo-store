// Halaman chat pembeli: daftar percakapan + ruang chat.
// ?order=CODE membuka/membuat percakapan untuk pesanan itu;
// ?product=slug membuka/membuat percakapan untuk produk itu.
"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import ChatRoom from "@/components/ChatRoom";
import { authedFetch } from "@/lib/auth-fetch";
import { supabaseBrowser } from "@/lib/supabase-browser";
import type { Conversation } from "@/components/ChatRoom";

function ChatPageInner() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("order") ?? undefined;
  const productSlug = searchParams.get("product") ?? undefined;
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    async function load() {
      setError("");
      try {
        // Chat dikunci: hanya pembeli yang sudah daftar/login.
        const { data: sessionData } = await supabaseBrowser.auth.getUser();
        if (!sessionData.user) {
          setLocked(true);
          return;
        }
        const res = await authedFetch(`/api/chat/conversations`);
        const data = await res.json().catch(() => null);
        if (res.ok && Array.isArray(data?.conversations)) {
          setConvs(data.conversations);
          if (!orderCode && !productSlug && data.conversations.length > 0) setActiveId(data.conversations[0].id);
        } else if (!res.ok) {
          setError("Gagal memuat chat. Coba lagi ya.");
        }
      } catch {
        setError("Gagal memuat chat. Periksa koneksi lalu coba lagi.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [orderCode, productSlug]);

  // Hapus riwayat chat: percakapan + semua pesan & fotonya.
  const deleteConv = async (id: string) => {
    if (!window.confirm("Hapus riwayat chat ini? Semua pesan dan foto di dalamnya ikut terhapus dan tidak bisa dikembalikan.")) return;
    try {
      const res = await authedFetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) { setError("Gagal menghapus riwayat chat. Coba lagi ya."); return; }
      setConvs((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) setActiveId(null);
    } catch {
      setError("Gagal menghapus riwayat chat. Coba lagi ya.");
    }
  };

  return (
    <>
      <Header />
      <main className="container" style={{ padding: "24px 0 48px" }}>
        <h1 style={{ marginTop: 0 }}>Chat 💬</h1>
        <p style={{ color: "#8a6a72" }}>Tanya owner tentang produk atau pesananmu — bisa kirim foto. Balasan owner juga muncul sebagai notifikasi 🔔.</p>
        <div style={{ margin: "4px 0 16px" }}>
          <a href="https://wa.me/6281533278757" target="_blank" rel="noreferrer" className="btn" style={{ background: "#25D366", color: "#fff", textDecoration: "none" }}>💬 Chat WhatsApp Owner</a>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 16 }}>
          {convs.length > 0 && !orderCode && !productSlug ? (
            <div className="card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {convs.map((c) => (
                <span key={c.id} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                  <button type="button" className={`btn${activeId === c.id ? "" : " secondary"}`} onClick={() => setActiveId(c.id)}>
                    {c.buyer_name ?? "Chat"} {c.order_code ? `· ${c.order_code}` : ""}
                  </button>
                  <button type="button" className="btn secondary" title="Hapus riwayat chat ini" aria-label={`Hapus riwayat chat ${c.buyer_name ?? ""}`} onClick={() => void deleteConv(c.id)} style={{ padding: "6px 10px" }}>🗑</button>
                </span>
              ))}
              <button type="button" className="btn secondary" onClick={() => setActiveId(null)}>＋ Chat baru</button>
            </div>
          ) : null}
          {loading ? (
            <p>Memuat chat…</p>
          ) : locked ? (
            <div className="card" style={{ textAlign: "center", padding: 28 }}>
              <div style={{ fontSize: 42 }}>🔒</div>
              <h2 style={{ margin: "8px 0" }}>Chat dikunci</h2>
              <p style={{ color: "#8a6a72" }}>Chat dengan owner hanya untuk pembeli yang sudah daftar atau login. Daftar dulu ya, gratis.</p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
                <Link href="/login" className="btn">Masuk</Link>
                <Link href="/login?mode=daftar" className="btn secondary">Daftar</Link>
              </div>
            </div>
          ) : error ? (
            <div className="card">
              <p>{error}</p>
              <button type="button" className="btn" onClick={() => window.location.reload()}>Coba lagi</button>
            </div>
          ) : (
            <ChatRoom key={`${activeId ?? "new"}-${orderCode ?? ""}-${productSlug ?? ""}`} conversationId={activeId} orderCode={orderCode} productSlug={productSlug} onConversationDeleted={(id) => { setConvs((prev) => prev.filter((c) => c.id !== id)); if (activeId === id) setActiveId(null); }} />
          )}
          <p style={{ fontSize: 13 }}>
            <Link href="/pesanan">← Lihat pesanan</Link> · <Link href="/">Kembali ke toko</Link>
          </p>
        </div>
      </main>
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense>
      <ChatPageInner />
    </Suspense>
  );
}
