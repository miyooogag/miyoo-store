// API Top-up owner — GET: daftar semua permintaan isi saldo (pending dulu).
// Hanya owner. Dipakai dashboard owner untuk menyetujui/menolak top-up.
// Jeda ~1 menit: top-up yang masih 'pending'/'waiting_verification' baru
// terlihat owner kalau sudah berumur ≥ 60 detik sejak bukti diunggah
// (submitted_at, fallback created_at) — pembeli sempat membatalkan dulu.
// Top-up yang sudah 'paid'/'failed'/'cancelled' selalu terlihat (riwayat).
// Notifikasi ke owner dikirim malas di sini: untuk top-up
// 'waiting_verification' yang sudah ≥ 60 detik dan belum pernah
// diberitahu (notified_at null), buat notifikasi lalu tandai notified_at.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";
import { notifyOwner } from "@/lib/owner-notify";

const OWNER_DELAY_MS = 60 * 1000;

export async function GET(req: Request) {
  if (!(await getOwnerUser(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = adminSupabase();
  const { data, error } = await db
    .from("topups")
    .select("id,user_id,customer_name,customer_email,amount,payment_status,payment_proof_path,created_at,submitted_at,notified_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const now = Date.now();
  const rows = (data ?? []) as {
    id: string; user_id: string; customer_name: string; customer_email: string;
    amount: number; payment_status: string; payment_proof_path: string | null;
    created_at: string; submitted_at: string | null; notified_at: string | null;
  }[];
  const visible = rows.filter((t) => {
    if (t.payment_status !== "pending" && t.payment_status !== "waiting_verification") return true;
    const since = new Date(t.submitted_at ?? t.created_at).getTime();
    return now - since >= OWNER_DELAY_MS;
  });
  // Kirim notifikasi (sekali saja) untuk yang sudah lewat jeda 1 menit.
  for (const t of visible) {
    if (t.payment_status === "waiting_verification" && !t.notified_at) {
      try {
        await notifyOwner({
          type: "proof",
          title: "Bukti top-up masuk",
          body: `Top-up Rp${Number(t.amount).toLocaleString("id-ID")} menunggu verifikasi.`,
          link: "/owner",
        });
        await db.from("topups").update({ notified_at: new Date().toISOString() }).eq("id", t.id);
      } catch {}
    }
  }
  return NextResponse.json({
    topups: visible.map(({ notified_at: _n, submitted_at: _s, ...t }) => t),
  });
}
