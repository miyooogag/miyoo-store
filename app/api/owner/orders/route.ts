import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { adminSupabase } from "@/lib/supabase";

async function authorizedOwner() {
  const cookieStore = await cookies();
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll() { return cookieStore.getAll() }, setAll(values: { name: string; value: string; options: CookieOptions }[]) {} } });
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
