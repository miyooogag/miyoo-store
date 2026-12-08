import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { z } from "zod";

const schema = z.object({
  product_id: z.string().uuid(),
  customer_name: z.string().min(2),
  customer_email: z.string().email(),
  whatsapp: z.string().optional(),
  payment_method: z.enum(["bank_transfer", "qris"]),
  qty: z.coerce.number().int().min(1).optional().default(1),
  user_id: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      return NextResponse.json({ error: "Data checkout tidak valid." }, { status: 400 });
    }
    const db = adminSupabase();
    const { data: p, error: pe } = await db
      .from("products")
      .select("id,name,price,is_published,stock")
      .eq("id", parsed.data.product_id)
      .single();
    if (pe || !p || !p.is_published) {
      return NextResponse.json({ error: "Produk tidak tersedia." }, { status: 404 });
    }
    const quantity = Math.max(1, Math.floor(parsed.data.qty));
    const lineTotal = p.price * quantity;
    const orderCode = `MYO-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const orderRow: Record<string, unknown> = {
      order_code: orderCode,
      customer_name: parsed.data.customer_name,
      customer_email: parsed.data.customer_email,
      whatsapp: parsed.data.whatsapp || null,
      total_amount: lineTotal,
      payment_status: "pending",
      order_status: "pending_payment",
      payment_method: parsed.data.payment_method,
    };
    if (parsed.data.user_id) orderRow.user_id = parsed.data.user_id;
    let { data: order, error } = await db.from("orders").insert(orderRow).select().single();
    if (error && parsed.data.user_id) {
      // Kolom user_id mungkin belum ada di database live: ulangi tanpa user_id.
      delete orderRow.user_id;
      ({ data: order, error } = await db.from("orders").insert(orderRow).select().single());
    }
    if (error) throw error;
    const { error: itemError } = await db.from("order_items").insert({
      order_id: order.id,
      product_id: p.id,
      product_name: p.name,
      quantity,
      unit_price: p.price,
      line_total: lineTotal,
    });
    if (itemError) throw itemError;
    await db.from("payments").insert({
      order_id: order.id,
      provider: parsed.data.payment_method,
      status: "pending",
      amount: lineTotal,
    });
    const wantsJson = (req.headers.get("accept") || "").includes("application/json");
    if (wantsJson) {
      return NextResponse.json({ code: order.order_code }, { status: 201 });
    }
    return NextResponse.redirect(new URL(`/orders/${order.order_code}`, req.url), 303);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Pesanan gagal dibuat. Periksa konfigurasi database." }, { status: 500 });
  }
}
