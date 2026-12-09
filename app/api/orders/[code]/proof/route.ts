// Upload bukti pembayaran (gambar) ke bucket privat payment-proofs.
// Pembeli harus pemilik pesanan: cocok user_id/email sesi ATAU guest_id.
// Setelah upload: payment_status='waiting_verification' (menunggu owner).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { notifyOwner } from "@/lib/owner-notify";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const db = adminSupabase();
    const { data: order, error } = await db
      .from("orders")
      .select("id,order_code,user_id,guest_id,customer_email,order_status,payment_status")
      .eq("order_code", code)
      .single();
    if (error || !order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    if (order.order_status === "cancelled" || order.order_status === "completed") {
      return NextResponse.json({ error: "Pesanan ini sudah tidak bisa diubah." }, { status: 400 });
    }
    // Kepemilikan: sesi login (user_id/email) atau guest_id dari form.
    const user = await getAuthUser(req);
    const form = await req.formData();
    const guestId = typeof form.get("guest_id") === "string" ? (form.get("guest_id") as string) : undefined;
    const owns =
      (user && order.user_id && order.user_id === user.id) ||
      (user?.email && order.customer_email === user.email) ||
      (guestId && order.guest_id && order.guest_id === guestId);
    if (!owns) return NextResponse.json({ error: "Bukti hanya bisa diunggah pemilik pesanan." }, { status: 403 });
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File bukti wajib diisi." }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Bukti harus berupa gambar." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Ukuran bukti maksimal 5 MB." }, { status: 400 });
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${order.order_code}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await db.storage.from("payment-proofs").upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) return NextResponse.json({ error: "Gagal mengunggah bukti. Bucket payment-proofs mungkin belum dibuat (lihat supabase/migrations-stage2.sql)." }, { status: 500 });
    const { error: updErr } = await db.from("orders").update({ payment_status: "waiting_verification", payment_proof_path: path }).eq("id", order.id);
    if (updErr) {
      // Kolom payment_proof_path mungkin belum ada: tetap ubah statusnya.
      const retry = await db.from("orders").update({ payment_status: "waiting_verification" }).eq("id", order.id);
      if (retry.error) throw retry.error;
    }
    // Beri tahu owner (lonceng dashboard): ada bukti pembayaran masuk.
    await notifyOwner({
      type: "proof",
      title: "Bukti pembayaran masuk",
      body: `Pesanan ${code} menunggu verifikasi.`,
      link: "/owner",
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengunggah bukti pembayaran." }, { status: 500 });
  }
}
