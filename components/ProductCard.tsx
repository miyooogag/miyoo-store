import Link from "next/link";
import AddToCartButton from "@/components/AddToCartButton";
import type { Product } from "@/lib/types";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link href={`/products/${product.slug}`}>
        <div className="product-card-img">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} />
          ) : (
            <span style={{ fontSize: 54 }}>🎀</span>
          )}
        </div>
        <div style={{ padding: 16 }}>
          <span className="pill">{(product as { category?: string }).category ?? "Digital"}</span>
          <h3 style={{ margin: "10px 0 6px", fontSize: 16 }}>{product.name}</h3>
          <strong style={{ color: "#C23747" }}>Rp {Number(product.price).toLocaleString("id-ID")}</strong>
          <p style={{ fontSize: 12, color: "#987f87", marginBottom: 0 }}>Lihat detail produk →</p>
        </div>
      </Link>
      <div style={{ padding: "0 16px 16px" }}>
        <AddToCartButton id={product.id} slug={product.slug} name={product.name} price={Number(product.price)} image_url={product.image_url} />
      </div>
    </article>
  );
}
