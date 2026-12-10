// API Top-up owner — POST /api/owner/topups/approve: setujui/tolak top-up.
// Body: { topup_id, approve: true | false }. Hanya owner.
// Setujui: status 'paid' + coin pembeli bertambah (credit_wallet, atomik;
// 1 coin = Rp20). Tolak: status 'failed'.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";
import { getOwnerUserId } from "@/lib/owner-notify";
import { postOwnerGreeting } from "@/lib/public-greeting";
import { COIN_RATE } from "@/lib/coins";

export async function POST(req: Request) {
  if (!(await getOwnerUser(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const topupId = typeof body?.topup_id === "string" ? body.topup_id : "";
  const approve = body?.approve === true;
  if (!topupId) return NextResponse.json({ error: "topup_id wajib diisi." }, { status: 400 });
  const db = adminSupabase();
  const { data: topup, error } = await db
    .from("topups")
    .select("id,user_id,customer_name,amount,payment_status")
    .eq("id", topupId)
    .single();
  if (error || !topup) return NextResponse.json({ error: "Top-up tidak ditemukan." }, { status: 404 });
  const t = topup as { id: string; user_id: string; customer_name: string; amount: number; payment_status: string };
  if (t.payment_status === "paid") return NextResponse.json({ error: "Top-up ini sudah disetujui." }, { status: 400 });
  if (t.payment_status === "failed") return NextResponse.json({ error: "Top-up ini sudah ditolak." }, { status: 400 });
  if (t.payment_status === "cancelled") return NextResponse.json({ error: "Top-up ini sudah dibatalkan pembeli." }, { status: 400 });
  if (t.payment_status === "waiting_verification") {
    // Jeda ~1 menit sejak bukti diunggah sebelum owner boleh memutuskan.
    const { data: when } = await db.from("topups").select("submitted_at,created_at").eq("id", t.id).single();
    const since = new Date(((when as { submitted_at: string | null; created_at: string } | null)?.submitted_at ?? (when as { created_at: string } | null)?.created_at ?? new Date().toISOString())).getTime();
    if (Date.now() - since < 60 * 1000) {
      return NextResponse.json({ error: "Top-up ini baru masuk, tunggu sebentar sebelum diputuskan." }, { status: 400 });
    }
  }
  if (approve) {
    // Coin yang masuk = rupiah top-up / 20 (1 coin = Rp20).
    const coins = Math.floor(Number(t.amount) / COIN_RATE);
    const { error: creditErr } = await db.rpc("credit_wallet", {
      p_user_id: t.user_id,
      p_amount: coins,
      p_description: `Top-up ${coins.toLocaleString("id-ID")} coin (Rp${Number(t.amount).toLocaleString("id-ID")})`,
      p_reference: t.id,
    });
    if (creditErr) return NextResponse.json({ error: creditErr.message }, { status: 500 });
    const { error: updErr } = await db.from("topups").update({ payment_status: "paid" }).eq("id", t.id);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    // Sambutan otomatis di Chat Publik dari akun owner (bukan top-up owner).
    try {
      const ownerId = await getOwnerUserId();
      if (t.user_id !== ownerId) {
        await postOwnerGreeting(`🪙 ${t.customer_name} baru saja top-up ${coins} coin! Terima kasih~ ♡`);
      }
    } catch {}
    return NextResponse.json({ ok: true, payment_status: "paid" });
  }
  const { error: updErr } = await db.from("topups").update({ payment_status: "failed" }).eq("id", t.id);
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, payment_status: "failed" });
}
