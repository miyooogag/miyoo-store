import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { adminSupabase } from "@/lib/supabase";

async function authorizedOwner() {
  const cookieStore = await cookies();
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll() { return cookieStore.getAll() }, setAll(values: { name: string; value: string; options: CookieOptions }[]) { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } } });
  const { data: { user } } = await client.auth.getUser();
  return user?.email === process.env.OWNER_EMAIL;
}

export async function GET(req: Request) {
  if (!(await authorizedOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = adminSupabase();
  const code = new URL(req.url).searchParams.get("code");
  const { data: orders, error } = await supabase.from("orders").select("id,order_code,customer_name,customer_email,whatsapp,total_amount,payment_method,payment_status,order_status,created_at").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const list = orders ?? [];
  const ids = list.map((o: any) => o.id);
  let items: any[] = [];
  if (ids.length) {
    const { data } = await supabase.from("order_items").select("id,order_id,product_id,product_name,quantity,unit_price,line_total").in("order_id", ids);
    items = data ?? [];
  }
  const productIds = [...new Set(items.map((i: any) => i.product_id).filter(Boolean))];
  let products: any[] = [];
  if (productIds.length) {
    const { data } = await supabase.from("products").select("id,name,slug").in("id", productIds);
    products = data ?? [];
  }
  const byId = new Map(products.map((p: any) => [p.id, p]));
  const withItems = list.map((o: any) => ({ ...o, items: items.filter((i: any) => i.order_id === o.id).map((i: any) => ({ ...i, product_slug: byId.get(i.product_id)?.slug ?? null, product_display_name: byId.get(i.product_id)?.name ?? i.product_name })) }));
  if (code) {
    const one = withItems.find((o: any) => o.order_code === code);
    if (!one) return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ order: one });
  }
  return NextResponse.json({ orders: withItems });
}

const paymentStatuses = ["pending", "paid", "failed"] as const;
const orderStatuses = ["pending_payment", "processing", "completed", "cancelled"] as const;

// PATCH /api/owner/orders — hanya Owner (session email === OWNER_EMAIL).
// Body: { id?: string; code?: string; payment_status?: "pending" | "paid" | "failed"; order_status?: "pending_payment" | "processing" | "completed" | "cancelled" }
// Menandai pesanan selesai otomatis menandai pembayaran lunas bila belum dikirim payment_status.
export async function PATCH(req: Request) {
  try {
    if (!(await authorizedOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" && body.id.trim() ? body.id.trim() : undefined;
    const code = typeof body?.code === "string" && body.code.trim() ? body.code.trim() : undefined;
    const payment_status = body?.payment_status;
    const order_status = body?.order_status;
    if (!id && !code) return NextResponse.json({ error: "id atau code wajib diisi." }, { status: 400 });
    if (payment_status !== undefined && !(paymentStatuses as readonly string[]).includes(payment_status)) return NextResponse.json({ error: "payment_status tidak valid." }, { status: 400 });
    if (order_status !== undefined && !(orderStatuses as readonly string[]).includes(order_status)) return NextResponse.json({ error: "order_status tidak valid." }, { status: 400 });
    if (payment_status === undefined && order_status === undefined) return NextResponse.json({ error: "Tidak ada status yang diubah." }, { status: 400 });
    const updates: Record<string, string> = {};
    if (payment_status !== undefined) updates.payment_status = payment_status;
    if (order_status !== undefined) {
      updates.order_status = order_status;
      if (order_status === "completed" && payment_status === undefined) updates.payment_status = "paid";
    }
    let query = adminSupabase().from("orders").update(updates).select("id,order_code,payment_status,order_status");
    if (id) query = query.eq("id", id);
    else query = query.eq("order_code", code!);
    const { data, error } = await query.single();
    if (error || !data) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, order: data });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memperbarui status pesanan." }, { status: 500 });
  }
}
