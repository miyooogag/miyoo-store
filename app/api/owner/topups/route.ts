// API Top-up owner — GET: daftar semua permintaan isi saldo (pending dulu).
// Hanya owner. Dipakai dashboard owner untuk menyetujui/menolak top-up.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

export async function GET(req: Request) {
  if (!(await getOwnerUser(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await adminSupabase()
    .from("topups")
    .select("id,user_id,customer_name,customer_email,amount,payment_status,payment_proof_path,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ topups: data ?? [] });
}
