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
import { getGuestId } from "@/lib/guest";
import type { Conversation } from "@/components/ChatRoom";

function ChatPageInner() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("order") ?? undefined;
  const productSlug = searchParams.get("product") ?? undefined;
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await authedFetch(`/api/chat/conversations?guest_id=${encodeURIComponent(getGuestId())}`);
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.conversations)) {
        setConvs(data.conversations);
        if (!orderCode && !productSlug && data.conversations.length > 0) setActiveId(data.conversations[0].id);
      }
      setLoading(false);
    }
    void load();
  }, [orderCode, productSlug]);

  return (
    <>
      <Header />
      <main className="container" style={{ padding: "24px 0 48px" }}>
        <h1 style={{ marginTop: 0 }}>Chat 💬</h1>
        <p style={{ color: "#8a6a72" }}>Tanya owner tentang produk atau pesananmu — bisa kirim foto. Balasan owner juga muncul sebagai notifikasi 🔔.</p>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 16 }}>
          {convs.length > 0 && !orderCode && !productSlug ? (
            <div className="card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {convs.map((c) => (
                <button key={c.id} type="button" className={`btn${activeId === c.id ? "" : " secondary"}`} onClick={() => setActiveId(c.id)}>
                  {c.buyer_name ?? "Chat"} {c.order_code ? `· ${c.order_code}` : ""}
                </button>
              ))}
              <button type="button" className="btn secondary" onClick={() => setActiveId(null)}>＋ Chat baru</button>
            </div>
          ) : null}
          {loading ? (
            <p>Memuat chat…</p>
          ) : (
            <ChatRoom key={`${activeId ?? "new"}-${orderCode ?? ""}-${productSlug ?? ""}`} conversationId={activeId} orderCode={orderCode} productSlug={productSlug} />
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
