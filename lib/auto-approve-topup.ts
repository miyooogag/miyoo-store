// Persetujuan top-up OTOMATIS — dipakai saat notifikasi DANA cocok DAN bukti
// sudah diunggah ("otomatis kalau ada bukti").
// Keamanan (user minta keamanannya dijaga):
//  - Hanya top-up berstatus waiting_verification (bukti sudah diunggah).
//  - Jumlah harus sama persis + dalam 2 jam terakhir (pencocokan webhook).
//  - Kalau ada >1 top-up waiting_verification dengan jumlah sama, JANGAN
//    auto-approve (ambigu — biar owner yang memutuskan manual).
//  - Klaim atomik: status diubah ke 'paid' HANYA kalau masih
//    waiting_verification (satu pemenang; pemicu ganda tidak bisa dobel isi).
//  - Idempotent: sebelum isi coin, cek wallet_transactions — kalau sudah ada
//    transaksi top-up dengan reference = id top-up ini, coin tidak diisi lagi.
//  - Kalau pengisian coin gagal, status dikembalikan ke waiting_verification.
//  - Coin tetap tidak pernah masuk tanpa bukti + notifikasi yang cocok.
import { adminSupabase } from "@/lib/supabase";
import { COIN_RATE } from "@/lib/coins";
import { getOwnerUserId, notifyOwner } from "@/lib/owner-notify";
import { postOwnerGreeting } from "@/lib/public-greeting";

export async function tryAutoApproveTopup(topupId: string): Promise<{ approved: boolean; coins?: number; reason?: string }> {
  const db = adminSupabase();
  const { data: topup, error } = await db
    .from("topups")
    .select("id,user_id,customer_name,amount,payment_status")
    .eq("id", topupId)
    .single();
  if (error || !topup) return { approved: false, reason: "not-found" };
  const t = topup as { id: string; user_id: string; customer_name: string; amount: number; payment_status: string };
  if (t.payment_status !== "waiting_verification") return { approved: false, reason: "not-waiting" };

  // Ambigu: lebih dari satu top-up menunggu dengan jumlah sama -> manual.
  const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const { data: same } = await db
    .from("topups")
    .select("id")
    .eq("amount", t.amount)
    .eq("payment_status", "waiting_verification")
    .gte("created_at", since);
  if ((same ?? []).length !== 1) return { approved: false, reason: "ambiguous" };

  // Klaim atomik: hanya pemenang klaim yang lanjut isi coin.
  const { data: claimed, error: claimErr } = await db
    .from("topups")
    .update({ payment_status: "paid" })
    .eq("id", t.id)
    .eq("payment_status", "waiting_verification")
    .select("id");
  if (claimErr || !claimed || claimed.length === 0) return { approved: false, reason: "already-handled" };

  const coins = Math.floor(Number(t.amount) / COIN_RATE);
  // Idempotent: coin sudah pernah diisi untuk top-up ini? Jangan isi lagi.
  const { data: prev } = await db
    .from("wallet_transactions")
    .select("id")
    .eq("reference_code", t.id)
    .eq("type", "topup")
    .limit(1);
  if (!prev || prev.length === 0) {
    const { error: creditErr } = await db.rpc("credit_wallet", {
      p_user_id: t.user_id,
      p_amount: coins,
      p_description: `Top-up ${coins.toLocaleString("id-ID")} coin (Rp${Number(t.amount).toLocaleString("id-ID")})`,
      p_reference: t.id,
    });
    if (creditErr) {
      // Gagal isi coin: kembalikan status supaya bisa dicoba lagi / manual.
      await db.from("topups").update({ payment_status: "waiting_verification" }).eq("id", t.id);
      return { approved: false, reason: "credit-failed" };
    }
  }
  // Sambutan otomatis di Chat Publik (bukan top-up owner) + beri tahu owner.
  try {
    const ownerId = await getOwnerUserId();
    if (t.user_id !== ownerId) {
      await postOwnerGreeting(`🪙 ${t.customer_name} baru saja top-up ${coins} coin! Terima kasih~ ♡`);
    }
  } catch {}
  try {
    await notifyOwner({
      type: "proof",
      title: "Top-up disetujui otomatis",
      body: `${t.customer_name} top-up Rp${Number(t.amount).toLocaleString("id-ID")} (${coins} coin) — bukti + notifikasi DANA cocok.`,
      link: "/owner",
    });
  } catch {}
  return { approved: true, coins };
}
