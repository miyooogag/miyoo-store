// API Saldo — GET: saldo + riwayat transaksi + top-up milik pengguna login.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const supabase = adminSupabase();
  const { data: wallet } = await supabase.from("wallets").select("balance").eq("user_id", user.id).maybeSingle();
  const { data: tx } = await supabase
    .from("wallet_transactions")
    .select("id,type,amount,description,reference_code,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const { data: topups } = await supabase
    .from("topups")
    .select("id,amount,payment_status,payment_proof_path,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  return NextResponse.json({
    balance: Number((wallet as { balance: number } | null)?.balance ?? 0),
    transactions: (tx ?? []).map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      description: t.description,
      reference_code: t.reference_code,
      created_at: t.created_at,
    })),
    topups: (topups ?? []).map((t) => ({
      id: t.id,
      amount: Number(t.amount),
      payment_status: t.payment_status,
      has_proof: !!t.payment_proof_path,
      created_at: t.created_at,
    })),
  });
}
