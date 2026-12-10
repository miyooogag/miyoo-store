// API Saldo — POST /api/wallet/topup/[id]/cancel: pembeli membatalkan
// top-up-nya sendiri, selama owner belum menyetujui/menolak.
// Boleh dibatalkan saat status 'pending' atau 'waiting_verification'.
// Sudah 'paid' / 'failed' / 'cancelled' tidak bisa dibatalkan.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
    const db = adminSupabase();
    const { data: topup, error } = await db
      .from("topups")
      .select("id,user_id,payment_status")
      .eq("id", id)
      .single();
    if (error || !topup) return NextResponse.json({ error: "Top-up tidak ditemukan." }, { status: 404 });
    if ((topup as { user_id: string }).user_id !== user.id) {
      return NextResponse.json({ error: "Top-up ini bukan milikmu." }, { status: 403 });
    }
    const status = (topup as { payment_status: string }).payment_status;
    if (status === "paid") return NextResponse.json({ error: "Top-up ini sudah disetujui." }, { status: 400 });
    if (status === "failed") return NextResponse.json({ error: "Top-up ini sudah ditolak." }, { status: 400 });
    if (status === "cancelled") return NextResponse.json({ error: "Top-up ini sudah dibatalkan." }, { status: 400 });
    const { error: updErr } = await db.from("topups").update({ payment_status: "cancelled" }).eq("id", id);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    return NextResponse.json({ ok: true, payment_status: "cancelled" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal membatalkan top-up." }, { status: 500 });
  }
}
