import Header from "@/components/Header";
import CompletionCelebration from "@/components/CompletionCelebration";
import { adminSupabase } from "@/lib/supabase";

// Selalu baca status terbaru dari database, supaya perubahan yang dibuat
// Owner di dashboard langsung terlihat sama di halaman ini setelah refresh.
export const dynamic = "force-dynamic";

const OWNER_WHATSAPP = "6281533278757";

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { data: order } = await adminSupabase().from("orders").select("id,order_code,customer_name,customer_email,whatsapp,total_amount,payment_method,payment_status,order_status,created_at").eq("order_code", code).single();
  if (!order) return (<main className="container" style={{ padding: "35px 0" }}><Header /><div className="card" style={{ padding: 24 }}><h1>Pesanan tidak ditemukan</h1><p>Periksa kembali Order ID kamu, lalu coba lagi.</p></div></main>);
  const { data: items } = await adminSupabase().from("order_items").select("product_name,quantity,unit_price,line_total").eq("order_id", order.id);
  const itemList = items ?? [];
  const productLines = itemList.map((i: any) => `- ${i.product_name} x${i.quantity} (Rp ${Number(i.line_total).toLocaleString("id-ID")})`).join("\n");
  const waText = `Halo MIYOO STORE! Saya baru membuat pesanan.\n\nKode pesanan: ${order.order_code}\nNama pembeli: ${order.customer_name}\nProduk:\n${productLines || "-"}\nTotal harga: Rp ${Number(order.total_amount).toLocaleString("id-ID")}`;
  const waUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(waText)}`;

  const isCancelled = order.order_status === "cancelled";
  const isCompleted = order.order_status === "completed";
  const isPaid = order.payment_status === "paid";
  const statusText = isCancelled ? "Dibatalkan" : isCompleted ? "Selesai" : isPaid ? "Sudah Dibayar" : "Menunggu Pembayaran";
  const statusMessage = isCancelled
    ? "Pesanan ini dibatalkan."
    : isCompleted
      ? "Pesanan ini sudah selesai / sudah dikirim. Terima kasih sudah berbelanja di MIYOO STORE."
      : isPaid
        ? "Pembayaran sudah diterima. Pesanan sedang disiapkan."
        : "Silakan selesaikan pembayaranmu. Setelah dibayar, Owner akan memproses pesananmu.";
  const statusBackground = isCancelled ? "#fde8e8" : isCompleted ? "#dcfce7" : isPaid ? "#dbeafe" : "#fef3c7";
  const statusColor = isCancelled ? "#991b1b" : isCompleted ? "#166534" : isPaid ? "#1e40af" : "#92400e";

  return (
    <main className="container" style={{ padding: "35px 0", maxWidth: 640 }}>
      <Header />
      <CompletionCelebration trigger={isCompleted ? order.order_code : null} onceKey={order.order_code} />
      <div className="card" style={{ padding: 24 }}>
        <span className="pill">{isCancelled ? "ORDER DIBATALKAN" : isCompleted ? "ORDER SELESAI" : "ORDER CONFIRMED"}</span>
        <h1>Detail pesanan</h1>
        <div role="status" aria-live="polite" style={{ marginTop: 20, padding: 20, borderRadius: 16, background: statusBackground, color: statusColor, textAlign: "center" }}>
          <p style={{ margin: "0 0 4px", fontSize: 13, letterSpacing: 2, fontWeight: 700 }}>STATUS PESANAN</p>
          <p style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>{statusText}</p>
          <p style={{ margin: "8px 0 0" }}>{statusMessage}</p>
          <p style={{ margin: "8px 0 0", fontSize: 13 }}>Pembayaran: {order.payment_status === "paid" ? "Lunas" : order.payment_status === "failed" ? "Gagal" : "Menunggu pembayaran"}</p>
        </div>
        <p>Order ID: <strong>{order.order_code}</strong></p>
        <p>Nama: <strong>{order.customer_name}</strong></p>
        <p>Email: {order.customer_email}</p>
        <p>WhatsApp: {order.whatsapp || "-"}</p>
        <h2 style={{ marginTop: 20 }}>Item pesanan</h2>
        {itemList.length === 0 ? <p>Item pesanan tidak ditemukan.</p> : (<ul style={{ paddingLeft: 18 }}>{itemList.map((i: any, idx: number) => (<li key={idx}>{i.product_name} — {i.quantity} x Rp {Number(i.unit_price).toLocaleString("id-ID")} = Rp {Number(i.line_total).toLocaleString("id-ID")}</li>))}</ul>)}
        <p>Total: <strong>Rp{Number(order.total_amount).toLocaleString("id-ID")}</strong></p>
        <p>Metode: {order.payment_method}</p>
        <p>Status pembayaran: <span className="pill">{order.payment_status}</span></p>
        <p>Status pesanan: {order.order_status}</p>
        <p style={{ marginTop: 24 }}>Simpan Order ID ini untuk mengecek status pesanan kamu.</p>
        <a href={waUrl} target="_blank" rel="noreferrer" className="btn" style={{ display: "flex", width: "100%", justifyContent: "center", background: "#25D366", color: "white", marginTop: 20 }}>Kirim Pesanan ke WhatsApp Owner</a>
        <p style={{ fontSize: 13, marginTop: 8 }}>Tombol ini membuka WhatsApp ke Owner MIYOO STORE (6281533278757) dengan rincian pesananmu sudah terisi otomatis.</p>
      </div>
      <div style={{ marginTop: 16 }}><a href="/">Kembali ke toko</a></div>
    </main>
  );
}
