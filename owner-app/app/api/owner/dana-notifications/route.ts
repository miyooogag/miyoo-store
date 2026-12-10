// API Owner — GET /api/owner/dana-notifications: notifikasi transfer DANA
// masuk (dari aplikasi pendengar notif di HP owner) + top-up yang cocok.
// Hanya owner. Dipakai seksi Top-up di dashboard owner.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

export async function GET(req: Request) {
  if (!(await getOwnerUser(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = adminSupabase();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db
    .from("dana_notifications")
    .select("id,amount,raw_text,title,matched_topup_id,received_at,created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []) as {
    id: string; amount: number | null; raw_text: string; title: string;
    matched_topup_id: string | null; received_at: string; created_at: string;
  }[];
  const ids = [...new Set(rows.map((r) => r.matched_topup_id).filter((x): x is string => !!x))];
  let topups: Record<string, { customer_name: string; payment_status: string; created_at: string }> = {};
  if (ids.length > 0) {
    const { data: t } = await db.from("topups").select("id,customer_name,payment_status,created_at").in("id", ids);
    for (const row of (t ?? []) as { id: string; customer_name: string; payment_status: string; created_at: string }[]) {
      topups[row.id] = row;
    }
  }
  return NextResponse.json({
    notifications: rows.map((r) => ({
      ...r,
      matched_topup: r.matched_topup_id ? topups[r.matched_topup_id] ?? null : null,
    })),
  });
}
