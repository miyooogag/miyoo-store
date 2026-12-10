// API Hadiah — GET: riwayat hadiah milik pengguna yang login.
// Diterima: hadiah emoji yang diterima + hadiah produk yang pesanannya
// sudah dibayar. Diberikan: hadiah yang dikirim (produk: status ikut
// status pembayaran pesanan — "Menunggu pembayaran" / "Terkirim").
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

type GiftRow = {
  id: string;
  sender_id: string;
  sender_name: string;
  recipient_id: string;
  recipient_name: string;
  gift_type: string;
  gift_key: string;
  gift_label: string;
  product_id: string | null;
  order_code: string | null;
  created_at: string;
};

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const supabase = adminSupabase();
  const { data: rows, error } = await supabase
    .from("gifts")
    .select("id,sender_id,sender_name,recipient_id,recipient_name,gift_type,gift_key,gift_label,product_id,order_code,created_at")
    .or(`recipient_id.eq.${user.id},sender_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const list = (rows ?? []) as GiftRow[];
  // Status pembayaran untuk hadiah produk (cek pesanan lewat order_code).
  const codes = [...new Set(list.filter((g) => g.gift_type === "product" && g.order_code).map((g) => g.order_code as string))];
  const payByCode: Record<string, string> = {};
  if (codes.length > 0) {
    const { data: orders } = await supabase.from("orders").select("order_code,payment_status").in("order_code", codes);
    for (const o of orders ?? []) payByCode[o.order_code as string] = o.payment_status as string;
  }
  const fmt = (g: GiftRow, status: string) => ({
    id: g.id,
    gift_type: g.gift_type,
    gift_key: g.gift_key,
    gift_label: g.gift_label,
    sender_name: g.sender_name,
    recipient_name: g.recipient_name,
    order_code: g.order_code,
    status,
    created_at: g.created_at,
  });
  const received = list
    .filter((g) => g.recipient_id === user.id)
    .filter((g) => g.gift_type === "emoji" || (g.order_code && payByCode[g.order_code] === "paid"))
    .map((g) => fmt(g, "Diterima"));
  const sent = list
    .filter((g) => g.sender_id === user.id)
    .map((g) =>
      fmt(
        g,
        g.gift_type === "emoji"
          ? "Terkirim"
          : g.order_code && payByCode[g.order_code] === "paid"
            ? "Terkirim"
            : "Menunggu pembayaran"
      )
    );
  return NextResponse.json({ received, sent });
}
