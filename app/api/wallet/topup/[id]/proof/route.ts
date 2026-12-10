// API Saldo — POST /api/wallet/topup/[id]/proof: upload bukti transfer DANA
// untuk satu top-up (gambar ke bucket privat payment-proofs, seperti bukti
// pesanan). Status jadi 'waiting_verification' (menunggu owner).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { notifyOwner } from "@/lib/owner-notify";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
    const db = adminSupabase();
    const { data: topup, error } = await db
      .from("topups")
      .select("id,user_id,amount,payment_status")
      .eq("id", id)
      .single();
    if (error || !topup) return NextResponse.json({ error: "Top-up tidak ditemukan." }, { status: 404 });
    if ((topup as { user_id: string }).user_id !== user.id) {
      return NextResponse.json({ error: "Top-up ini bukan milikmu." }, { status: 403 });
    }
    if ((topup as { payment_status: string }).payment_status === "paid") {
      return NextResponse.json({ error: "Top-up ini sudah disetujui." }, { status: 400 });
    }
    if ((topup as { payment_status: string }).payment_status === "failed") {
      return NextResponse.json({ error: "Top-up ini sudah ditolak." }, { status: 400 });
    }
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File bukti wajib diisi." }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Bukti harus berupa gambar." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Ukuran bukti maksimal 5 MB." }, { status: 400 });
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `topup/${id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await db.storage.from("payment-proofs").upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) return NextResponse.json({ error: "Gagal mengunggah bukti." }, { status: 500 });
    const { error: updErr } = await db
      .from("topups")
      .update({ payment_status: "waiting_verification", payment_proof_path: path })
      .eq("id", id);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    try {
      await notifyOwner({
        type: "proof",
        title: "Bukti top-up masuk",
        body: `Top-up Rp${Number((topup as { amount: number }).amount).toLocaleString("id-ID")} menunggu verifikasi.`,
        link: "/owner",
      });
    } catch {}
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengunggah bukti top-up." }, { status: 500 });
  }
}
