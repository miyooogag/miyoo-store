// Checkout — tamu boleh checkout tanpa login (pesanan diikat guest_id),
// pembeli login otomatis terisi nama/email dan pesanan masuk akunnya.
// Mendukung satu produk (?product=id) dan seluruh isi keranjang (?cart=1).
// SATU pesanan untuk semua item.
"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";
import { readCart, clearCart } from "@/lib/cart";
import { rupiahToCoins } from "@/lib/coins";

type Line = { product_id: string; name: string; price: number; qty: number };

function CheckoutForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get("product");
  const isCart = searchParams.get("cart") === "1";
  const [loggedIn, setLoggedIn] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [payment, setPayment] = useState<"dana" | "saldo">("dana");
  const [coins, setCoins] = useState<number | null>(null);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setLoggedIn(true);
      setName((user.user_metadata?.display_name as string) || "");
      setEmail(user.email ?? "");
      authedFetch("/api/wallet").then((r) => r.json().catch(() => null)).then((w) => {
        if (w && typeof w.balance === "number") setCoins(w.balance);
      }).catch(() => {});
    });
  }, []);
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
      if (!email.trim()) throw new Error("Isi emailmu dulu ya — untuk pengiriman produk & info pesanan.");
      const res = await authedFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ product_id: l.product_id, qty: l.qty })),
          customer_name: name.trim(),
          customer_email: email.trim(),
          whatsapp: whatsapp.trim() || undefined,
          payment_method: payment,
          guest_id: getGuestId(),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal membuat pesanan.");
      if (isCart) clearCart();
      router.push(`/orders/${body.code}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pesanan.");
      setSubmitting(false);
    }
  }

  if (lines === null) return (<><Header /><main className="container" style={{ padding: "42px 0" }}><p>Memuat produk…</p></main></>);
  if (lines.length === 0) return (<><Header /><main className="container" style={{ padding: "42px 0" }}><div className="card" style={{ maxWidth: 650, margin: "auto", padding: 26 }}><h1>Checkout ♡</h1><p>{isCart ? "Keranjangmu masih kosong." : "Produk tidak ditemukan."} <Link href="/">Kembali ke toko</Link></p></div></main></>);
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "42px 0" }}>
        <div className="card" style={{ maxWidth: 650, margin: "auto", padding: 26 }}>
          <h1 style={{ marginTop: 0 }}>Checkout ♡</h1>
          {lines.map((l) => (
            <p key={l.product_id}><b>{l.name}</b>{l.qty > 1 ? ` × ${l.qty}` : ""} — Rp {(l.price * l.qty).toLocaleString("id-ID")}</p>
          ))}
          <h2>Total: Rp {total.toLocaleString("id-ID")}</h2>
          {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
          {!loggedIn ? (
            <p style={{ background: "#FFF3BF", border: "2px solid #F39C3D", borderRadius: 12, padding: "10px 12px", fontSize: 13 }}>
              Kamu checkout sebagai tamu — pesanan tersimpan di perangkat ini. <Link href={`/login?next=${encodeURIComponent("/checkout?cart=1")}`} style={{ fontWeight: 800, color: "#C23747" }}>Masuk / daftar</Link> supaya pesanan tersimpan permanen di akunmu (cukup login sekali).
            </p>
          ) : null}
          <form onSubmit={submit} style={{ display: "grid", gap: 13 }}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" required />
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required readOnly={loggedIn} title={loggedIn ? "Email akunmu — pesanan tersimpan di akun ini" : ""} />
            <input className="input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Nomor WhatsApp (opsional)" />
            <div style={{ display: "grid", gap: 8 }}>
              <label style={{ background: "#FDF3E1", border: "2px solid #DE4A5B", borderRadius: 12, padding: "10px 12px", fontSize: 13, display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                <input type="radio" name="payment" checked={payment === "dana"} onChange={() => setPayment("dana")} />
                <span><strong>DANA</strong> — transfer manual (uang langsung masuk DANA owner, bukan QRIS). Bayar lalu upload bukti di halaman pesanan.</span>
              </label>
              {loggedIn ? (
                <label style={{ background: "#fff6d8", border: "2px solid #FFD700", borderRadius: 12, padding: "10px 12px", fontSize: 13, display: "flex", gap: 8, alignItems: "center", cursor: coins !== null && coins >= rupiahToCoins(total) ? "pointer" : "not-allowed", opacity: coins !== null && coins >= rupiahToCoins(total) ? 1 : 0.7 }}>
                  <input type="radio" name="payment" checked={payment === "saldo"} onChange={() => setPayment("saldo")} disabled={coins === null || coins < rupiahToCoins(total)} />
                  <span><strong>🪙 Coin</strong> — bayar {rupiahToCoins(total).toLocaleString("id-ID")} 🪙 langsung, pesanan langsung diproses (tidak perlu upload bukti). Saldo kamu: {coins === null ? "…" : `${coins.toLocaleString("id-ID")} 🪙`}{coins !== null && coins < rupiahToCoins(total) ? <> — <Link href="/saldo" style={{ fontWeight: 800 }}>isi coin dulu</Link></> : ""}</span>
                </label>
              ) : null}
            </div>
            <button className="btn" type="submit" disabled={submitting}>{submitting ? "Membuat pesanan…" : "Buat pesanan"}</button>
          </form>
          <p style={{ fontSize: 12, color: "#987f87" }}>Pesanan dibuat dengan status menunggu pembayaran. Produk digital baru dikirim setelah pembayaran diverifikasi owner. TIDAK ada pembayaran otomatis — bayar via DANA sebesar total pesanan, lalu upload buktinya di halaman pesanan.</p>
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
