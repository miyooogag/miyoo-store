// Detail pesanan: status, instruksi pembayaran manual, upload bukti,
// timeline 6 langkah, dan chat owner. Selalu baca status terbaru dari DB.
import Header from "@/components/Header";
import CompletionCelebration from "@/components/CompletionCelebration";
import CompleteOrderButton from "@/components/CompleteOrderButton";
import { buildWaOrderUrl } from "@/lib/wa-order";
import ProofUpload from "@/components/ProofUpload";
import DanaPayBox from "@/components/DanaPayBox";
import { adminSupabase } from "@/lib/supabase";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/status";
import Link from "next/link";

export const dynamic = "force-dynamic";

const DANA_CONFIGURED =
  !!process.env.DANA_NUMBER && !!process.env.DANA_ACCOUNT_NAME;

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { data: order } = await adminSupabase()
    .from("orders")
    .select("id,order_code,customer_name,customer_email,whatsapp,total_amount,payment_method,payment_status,order_status,payment_proof_path,buyer_completed,owner_completed,created_at")
    .eq("order_code", code)
    .single();
  if (!order) {
    return (
      <main className="container" style={{ padding: "35px 0" }}>
        <Header />
        <div className="card" style={{ padding: 24 }}>
          <h1>Pesanan tidak ditemukan</h1>
          <p>Periksa kembali kode pesanan kamu, lalu coba lagi.</p>
        </div>
      </main>
    );
  }
  const { data: items } = await adminSupabase().from("order_items").select("product_name,quantity,unit_price,line_total").eq("order_id", order.id);
  const itemList = (items ?? []) as { product_name: string; quantity: number; unit_price: number; line_total: number }[];

  const isCancelled = order.order_status === "cancelled";
  const isRejected = order.order_status === "rejected";
  const isCompleted = order.order_status === "completed";
  const isPaid = order.payment_status === "paid";
  const statusText = orderStatusLabel(order.order_status);
  const statusMessage = isCancelled
    ? "Pesanan ini dibatalkan."
    : isRejected
      ? "Pembayaran ditolak owner. Silakan chat owner untuk info lebih lanjut atau buat pesanan baru."
      : isCompleted
        ? "Pesanan ini sudah selesai / sudah dikirim. Terima kasih sudah berbelanja di MIYOO STORE."
        : isPaid
          ? "Pembayaran sudah diterima. Pesanan sedang disiapkan owner."
          : order.payment_status === "waiting_verification"
            ? "Bukti pembayaranmu sudah diunggah dan sedang diverifikasi owner."
            : "Pesananmu sudah dibuat. Kirim pesanan ini ke WhatsApp owner lewat tombol hijau di bawah — owner akan bantu proses pembayarannya.";
  const statusBackground = isCancelled || isRejected ? "#fde8e8" : isCompleted ? "#dcfce7" : isPaid ? "#dbeafe" : "#fef3c7";
  const statusColor = isCancelled || isRejected ? "#991b1b" : isCompleted ? "#166534" : isPaid ? "#1e40af" : "#92400e";

  // Timeline 6 langkah.
  const stepIndex =
    isCancelled || isRejected ? -1
    : isCompleted ? 5
    : order.order_status === "processing" ? 4
    : order.payment_status === "waiting_verification" ? 3
    : order.payment_proof_path ? 2
    : order.payment_status === "paid" ? 4
    : 1;
  const steps = [
    "Pesanan dibuat",
    "Menunggu pembayaran",
    "Bukti diunggah",
    "Menunggu verifikasi",
    "Diproses owner",
    "Selesai",
  ];

  return (
    <main className="container" style={{ padding: "35px 0", maxWidth: 680 }}>
      <Header />
      <CompletionCelebration trigger={isCompleted ? order.order_code : null} onceKey={order.order_code} />
      <div className="card" style={{ padding: 24 }}>
        <span className="pill">{isCancelled ? "ORDER DIBATALKAN" : isCompleted ? "ORDER SELESAI" : "ORDER CONFIRMED"}</span>
        <h1 style={{ marginBottom: 4 }}>Detail pesanan</h1>
        <div role="status" aria-live="polite" style={{ marginTop: 16, padding: 20, borderRadius: 16, background: statusBackground, color: statusColor, textAlign: "center" }}>
          <p style={{ margin: "0 0 4px", fontSize: 13, letterSpacing: 2, fontWeight: 700 }}>STATUS PESANAN</p>
          <p style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>{statusText}</p>
          <p style={{ margin: "8px 0 0" }}>{statusMessage}</p>
          <p style={{ margin: "8px 0 0", fontSize: 13 }}>Pembayaran: {paymentStatusLabel(order.payment_status)}</p>
        </div>

        {!isCompleted && !isCancelled && !isRejected ? (
          <div style={{ marginTop: 16 }}>
            <a href={buildWaOrderUrl({ order_code: order.order_code, customer_name: order.customer_name, customer_email: order.customer_email, whatsapp: order.whatsapp, total_amount: Number(order.total_amount), payment_method: order.payment_method }, itemList)} target="_blank" rel="noreferrer" className="btn" style={{ background: "#25D366", color: "#fff", textDecoration: "none", display: "block", textAlign: "center", padding: "12px" }}>
              💬 Kirim Pesanan ke WhatsApp Owner
            </a>
            <p style={{ fontSize: 13, margin: "8px 0 0", textAlign: "center" }}>Pesanan langsung masuk ke WA owner dengan format singkat — owner akan bantu proses pembayarannya.</p>
          </div>
        ) : null}

        <CompleteOrderButton code={order.order_code} orderStatus={order.order_status} buyerCompleted={Boolean((order as { buyer_completed?: boolean }).buyer_completed)} ownerCompleted={Boolean((order as { owner_completed?: boolean }).owner_completed)} />

        <h2 style={{ marginTop: 24 }}>Perjalanan pesanan</h2>
        {stepIndex === -1 ? (
          <p>{isCancelled ? "Pesanan dibatalkan." : "Pembayaran ditolak."}</p>
        ) : (
          <ol className="status-timeline">
            {steps.map((s, i) => (
              <li key={s} className={i < stepIndex ? "done" : i === stepIndex ? "current" : ""}>
                <span className="dot">{i < stepIndex ? "✓" : i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        )}

        <p style={{ marginTop: 20 }}>Kode pesanan: <strong>{order.order_code}</strong></p>
        <p>Nama: <strong>{order.customer_name}</strong></p>
        <p>Email: {order.customer_email}</p>
        <h2 style={{ marginTop: 20 }}>Item pesanan</h2>
        {itemList.length === 0 ? (
          <p>Item pesanan tidak ditemukan.</p>
        ) : (
          <ul style={{ paddingLeft: 18 }}>
            {itemList.map((i, idx) => (
              <li key={idx}>{i.product_name} — {i.quantity} x Rp {Number(i.unit_price).toLocaleString("id-ID")} = Rp {Number(i.line_total).toLocaleString("id-ID")}</li>
            ))}
          </ul>
        )}
        <p>Total: <strong>Rp {Number(order.total_amount).toLocaleString("id-ID")}</strong></p>
        <p>Metode: DANA</p>

        <h2 style={{ marginTop: 24 }}>Pembayaran manual — DANA</h2>
        {DANA_CONFIGURED ? (
          <DanaPayBox
            amount={Number(order.total_amount)}
            danaNumber={process.env.DANA_NUMBER as string}
            danaName={process.env.DANA_ACCOUNT_NAME as string}
          />
        ) : (
          <p>Detail DANA belum diisi owner. Silakan <strong>hubungi owner lewat chat</strong> untuk instruksi pembayaran.</p>
        )}

        {!isCompleted && !isCancelled && !isRejected ? (
          <ProofUpload code={order.order_code} hasProof={!!order.payment_proof_path} paymentStatus={order.payment_status} />
        ) : null}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 24 }}>
          <Link href={`/chat?order=${order.order_code}`} className="btn">💬 Chat owner soal pesanan ini</Link>
          <Link href="/pesanan" className="btn secondary">Lihat semua pesanan</Link>
        </div>
        <p style={{ fontSize: 13, marginTop: 12 }}>Simpan kode pesanan ini untuk mengecek status pesanan kamu.</p>
      </div>
      <div style={{ marginTop: 16 }}><Link href="/">← Kembali ke toko</Link></div>
    </main>
  );
}
