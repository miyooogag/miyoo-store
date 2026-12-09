// Keranjang belanja pembeli (localStorage per perangkat).
// Tamu boleh checkout tanpa login — pesanan diikat guest_id.
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { readCart, setCartQty, removeFromCart, type CartItem } from "@/lib/cart";

export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const refresh = () => setItems(readCart());
    refresh();
    window.addEventListener("miyoo-cart-changed", refresh);
    return () => window.removeEventListener("miyoo-cart-changed", refresh);
  }, []);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "32px 0 48px" }}>
        <h1 style={{ fontSize: 28 }}>Keranjang 🧺</h1>
        {items.length === 0 ? (
          <div className="card" style={{ padding: 36 }}>
            <p>Keranjangmu masih kosong.</p>
            <Link href="/#products" className="btn">Lihat Produk</Link>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gap: 12 }}>
              {items.map((it) => (
                <div key={it.id} className="card" style={{ padding: 16, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                  {it.image_url ? (
                    <img src={it.image_url} alt={it.name} style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 12 }} />
                  ) : (
                    <span style={{ fontSize: 36 }}>🎀</span>
                  )}
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <Link href={`/products/${it.slug}`}><strong>{it.name}</strong></Link>
                    <p style={{ margin: "4px 0" }}>Rp {it.price.toLocaleString("id-ID")}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <button type="button" className="btn secondary" aria-label="Kurangi jumlah" onClick={() => setCartQty(it.id, it.qty - 1)}>−</button>
                      <span>{it.qty}</span>
                      <button type="button" className="btn secondary" aria-label="Tambah jumlah" onClick={() => setCartQty(it.id, it.qty + 1)}>＋</button>
                      <button type="button" className="btn secondary" onClick={() => removeFromCart(it.id)}>Hapus</button>
                    </div>
                  </div>
                  <strong>Rp {(it.price * it.qty).toLocaleString("id-ID")}</strong>
                </div>
              ))}
            </div>
            <div className="card" style={{ padding: 20, marginTop: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div>Total</div>
                <strong style={{ fontSize: 22 }}>Rp {total.toLocaleString("id-ID")}</strong>
                <p style={{ margin: 0, fontSize: 13, color: "#987f87" }}>Tamu boleh checkout — pesanan tersimpan di perangkatmu. Masuk akun supaya tersimpan permanen.</p>
              </div>
              <Link href="/checkout?cart=1" className="btn">Lanjut ke Checkout ♡</Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
