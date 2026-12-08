"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { readCart, clearCart } from "@/lib/cart";
import { WhatsAppChatButton } from "@/components/WhatsAppButton";
// Checkout pembeli — WAJIB login dulu supaya pesanan tersimpan di akun.
// Mendukung satu produk (?product=id) dan seluruh isi keranjang (?cart=1).
// Nama dan email terisi otomatis dari akun pembeli.
type Line = { product_id: string; name: string; price: number; qty: number };
function CheckoutForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get("product");
  const isCart = searchParams.get("cart") === "1";
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [payment, setPayment] = useState("bank_transfer");
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      setUserId(user.id);
      setName((user.user_metadata?.display_name as string) || "");
      setEmail(user.email ?? "");
    });
  }, [router]);
  useEffect(() => {
    if (isCart) {
      setLines(readCart().map((i) => ({ product_id: i.id, name: i.name, price: i.price, qty: i.qty })));
      return;
    }
    if (!productId) { setLines([]); return; }
    supabaseBrowser.from("products").select("id,name,price").eq("id", productId).eq("is_published", true).single().then(({ data }) => {
      setLines(data ? [{ product_id: data.id, name: data.name, price: Number(data.price), qty: 1 }] : []);
    });
  }, [isCart, productId]);
  const total = (lines ?? []).reduce((sum, l) => sum + l.price * l.qty, 0);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (!lines || lines.length === 0) throw new Error("Tidak ada produk untuk di-checkout.");
      if (!name.trim()) throw new Error("Isi nama lengkapmu dulu ya.");
      let firstCode = "";
      for (const line of lines) {
        const fd = new FormData();
        fd.set("product_id", line.product_id);
        fd.set("qty", String(line.qty));
        fd.set("customer_name", name.trim());
        fd.set("customer_email", email.trim());
        fd.set("whatsapp", whatsapp.trim());
        fd.set("payment_method", payment);
        if (userId) fd.set("user_id", userId);
        const res = await fetch("/api/orders", { method: "POST", body: fd, headers: { Accept: "application/json" } });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal membuat pesanan.");
        if (!firstCode) firstCode = body.code as string;
      }
      if (isCart) clearCart();
      router.push(`/orders/${firstCode}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pesanan.");
      setSubmitting(false);
    }
  }
  if (!userId) return (<><Header /><main className="container" style={{ padding: "42px 0" }}><p>Memeriksa akunmu…</p></main></>);
  if (lines === null) return (<><Header /><main className="container" style={{ padding: "42px 0" }}><p>Memuat produk…</p></main></>);
  if (lines.length === 0) return (<><Header /><main className="container" style={{ padding: "42px 0" }}><div className="card" style={{ maxWidth: 650, margin: "auto", padding: 26 }}><h1>Checkout ♡</h1><p>{isCart ? "Keranjangmu masih kosong." : "Produk tidak ditemukan."} <a href="/">Kembali ke toko</a></p></div></main></>);
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "42px 0" }}>
        <div className="card" style={{ maxWidth: 650, margin: "auto", padding: 26 }}>
          <h1>Checkout ♡</h1>
          {lines.map((l) => (
            <p key={l.product_id}><b>{l.name}</b>{l.qty > 1 ? ` × ${l.qty}` : ""} — Rp {(l.price * l.qty).toLocaleString("id-ID")}</p>
          ))}
          <h2>Total: Rp {total.toLocaleString("id-ID")}</h2>
          {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
          <form onSubmit={submit} style={{ display: "grid", gap: 13 }}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" required />
            <input className="input" value={email} readOnly disabled title="Email akunmu — pesanan tersimpan di akun ini" />
            <input className="input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Nomor WhatsApp (opsional)" />
            <label>Metode pembayaran
              <select className="input" value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option value="bank_transfer">Transfer bank (verifikasi manual)</option>
                <option value="qris">QRIS (menunggu konfigurasi gateway)</option>
              </select>
            </label>
            <button className="btn" type="submit" disabled={submitting}>{submitting ? "Membuat pesanan…" : "Buat pesanan"}</button>
          </form>
          <WhatsAppChatButton style={{ marginTop: 13 }} />
          <p style={{ fontSize: 12, color: "#987f87" }}>Pesanan dibuat dengan status menunggu pembayaran dan tersimpan di akunmu. Produk digital baru tersedia setelah pembayaran diverifikasi.</p>
        </div>
      </main>
    </>
  );
}
export default function Checkout() {
  return (
    <Suspense>
      <CheckoutForm />
    </Suspense>
  );
}
