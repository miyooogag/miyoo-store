// API Saldo — POST /api/wallet/topup: buat permintaan isi saldo.
// Login wajib. Body: { amount } (Rp1.000 – Rp1.000.000).
// Bayarnya DANA manual seperti pesanan: scan QR di halaman saldo, lalu
// upload bukti di top-up itu. Owner setujui -> coin masuk (1 coin = Rp20).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { COIN_RATE } from "@/lib/coins";

const MIN_TOPUP = 1000;
const MAX_TOPUP = 1000000;

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk isi saldo." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const amount = Number(body?.amount);
  if (!Number.isInteger(amount) || amount < MIN_TOPUP || amount > MAX_TOPUP) {
    return NextResponse.json({ error: `Nominal top-up Rp${MIN_TOPUP.toLocaleString("id-ID")} – Rp${MAX_TOPUP.toLocaleString("id-ID")}.` }, { status: 400 });
  }
  const { data: full } = await adminSupabase().auth.admin.getUserById(user.id);
  const meta = (full?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (meta.display_name_raw as string) || (meta.display_name as string) || user.email?.split("@")[0] || "Pengguna";
  const { data, error } = await adminSupabase()
    .from("topups")
    .insert({
      user_id: user.id,
      customer_name: name,
      customer_email: user.email ?? "",
      amount,
      payment_status: "pending",
    })
    .select("id,amount,payment_status,created_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const coins = Math.floor(amount / COIN_RATE);
  return NextResponse.json({ ok: true, topup: data, coins }, { status: 201 });
}
