"use client";
import { useState } from "react";
import { addToCart } from "@/lib/cart";
// Tombol untuk memasukkan satu produk ke keranjang (localStorage).
export default function AddToCartButton({
  id,
  slug,
  name,
  price,
  image_url,
  className,
}: {
  id: string;
  slug: string;
  name: string;
  price: number;
  image_url: string | null;
  className?: string;
}) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      className={className ?? "btn"}
      onClick={() => {
        addToCart({ id, slug, name, price, image_url });
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1500);
      }}
    >
      {added ? "✓ Masuk Keranjang" : "＋ Keranjang"}
    </button>
  );
}
