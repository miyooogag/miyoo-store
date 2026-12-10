// Webhook DANA masuk — POST /api/dana-notify: menerima notifikasi transfer
// DANA yang diteruskan aplikasi "Miyoo DANA Notif" di HP owner.
// Aman: webhook ini TIDAK PERNAH mengisi coin — ia hanya mencatat
// notifikasi dan mencocokkannya dengan top-up yang menunggu (jumlah sama,
// ≤ 2 jam terakhir). Coin tetap hanya masuk lewat persetujuan owner.
// Secret dicek ke env DANA_NOTIFY_SECRET (diisi owner di Vercel).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";

export async function POST(req: Request) {
  const secret = process.env.DANA_NOTIFY_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook belum dikonfigurasi." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || body.secret !== secret) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const amount = typeof body.amount === "number" && Number.isFinite(body.amount) ? Math.floor(body.amount) : null;
  const rawText = typeof body.text === "string" ? body.text.slice(0, 500) : "";
  const title = typeof body.title === "string" ? body.title.slice(0, 200) : "";
  const receivedAt = typeof body.posted_at === "string" && !Number.isNaN(Date.parse(body.posted_at))
    ? new Date(body.posted_at).toISOString()
    : new Date().toISOString();
  const db = adminSupabase();

  // Cocokkan dengan top-up menunggu yang jumlahnya sama (≤ 2 jam terakhir),
  // utamakan yang sudah upload bukti. Jangan cocokkan yang sudah dicocokkan.
  let matchedId: string | null = null;
  if (amount !== null && amount > 0) {
    const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const { data: cands } = await db
      .from("topups")
      .select("id,payment_status,created_at")
      .eq("amount", amount)
      .in("payment_status", ["waiting_verification", "pending"])
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10);
    const { data: already } = await db.from("dana_notifications").select("matched_topup_id").not("matched_topup_id", "is", null);
    const used = new Set((already ?? []).map((r) => r.matched_topup_id as string));
    const list = (cands ?? []) as { id: string; payment_status: string; created_at: string }[];
    const pick =
      list.find((c) => c.payment_status === "waiting_verification" && !used.has(c.id)) ??
      list.find((c) => !used.has(c.id));
    if (pick) matchedId = pick.id;
  }

  const { error } = await db.from("dana_notifications").insert({
    amount,
    raw_text: rawText,
    title,
    matched_topup_id: matchedId,
    received_at: receivedAt,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, matched_topup_id: matchedId });
}
