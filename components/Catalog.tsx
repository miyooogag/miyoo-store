// Katalog + filter kategori + pencarian (klien).
"use client";
import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";
import { CATEGORIES } from "@/lib/status";

type ProductWithCategory = Product & { category?: string | null };

export default function Catalog({ products, initialQuery }: { products: ProductWithCategory[]; initialQuery: string }) {
  const [category, setCategory] = useState<string>("Semua");
  const [query, setQuery] = useState(initialQuery);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const cat = p.category ?? "Lainnya";
      if (category !== "Semua" && cat !== category) return false;
      if (q && !(p.name.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q))) return false;
      return true;
    });
  }, [products, category, query]);
  return (
    <>
      <div className="category-chips" role="group" aria-label="Filter kategori">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className={`category-chip${category === c ? " active" : ""}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      {initialQuery ? (
        <p style={{ fontSize: 13, color: "#987f87" }}>
          Hasil pencarian “{initialQuery}” — <button type="button" style={{ background: "none", border: 0, color: "#C23747", fontWeight: 800, cursor: "pointer" }} onClick={() => setQuery("")}>hapus pencarian</button>
        </p>
      ) : null}
      {filtered.length ? (
        <div className="product-grid">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: 36, textAlign: "center" }}>
          <div style={{ fontSize: 48 }}>🧺</div>
          <h3>Belum ada produk yang cocok</h3>
          <p>{products.length === 0 ? "Etalase masih kosong — produk akan tampil di sini setelah owner menerbitkannya." : "Coba kategori atau kata kunci lain."}</p>
        </div>
      )}
    </>
  );
}
