// API pesanan owner — hanya email owner (cek server-side via Bearer/cookie).
// GET: semua pesanan + item (opsional ?code=...). PATCH: ubah status.
// DELETE: hapus riwayat pesanan (permanen).
// Status tampilan (Indonesia) dipetakan di lib/status.ts.
//  - Setujui bukti: payment_status 'paid' + order_status 'processing'
//  - Tolak bukti:  payment_status 'failed' + order_status 'rejected'
//  - Selesai: lewat /api/orders/[code]/complete — dua arah, pembeli dan
//    owner harus sama-sama menekan Selesai. PATCH ini tidak lagi menerima
//    order_status 'completed' langsung.
//  - Batalkan:      order_status 'cancelled'
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

async function authorizedOwner(req: Request) {
  return (await getOwnerUser(req)) !== null;
}

export async function GET(req: Request) {
  if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = adminSupabase();
  const code = new URL(req.url).searchParams.get("code");
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id,order_code,customer_name,customer_email,whatsapp,total_amount,payment_method,payment_status,order_status,payment_proof_path,buyer_completed,owner_completed,created_at")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const list = (orders ?? []) as Record<string, unknown>[];
  const ids = list.map((o) => o.id as string);
  let items: Record<string, unknown>[] = [];
  if (ids.length) {
    const { data } = await supabase.from("order_items").select("id,order_id,product_id,product_name,quantity,unit_price,line_total").in("order_id", ids);
    items = (data ?? []) as Record<string, unknown>[];
  }
  const productIds = [...new Set(items.map((i) => i.product_id as string).filter(Boolean))];
  let products: Record<string, unknown>[] = [];
  if (productIds.length) {
    const { data } = await supabase.from("products").select("id,name,slug").in("id", productIds);
    products = (data ?? []) as Record<string, unknown>[];
  }
  const byId = new Map(products.map((p) => [p.id as string, p]));
  const withItems: Record<string, unknown>[] = list.map((o) => ({
    ...o,
    items: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({ ...i, product_slug: (byId.get(i.product_id as string)?.slug as string) ?? null, product_display_name: (byId.get(i.product_id as string)?.name as string) ?? i.product_name })),
  }));
  if (code) {
    const one = withItems.find((o) => o.order_code === code);
    if (!one) return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ order: one });
  }
  return NextResponse.json({ orders: withItems });
}

const paymentStatuses = ["pending", "waiting_verification", "paid", "failed"] as const;
const orderStatuses = ["pending_payment", "processing", "completed", "cancelled", "rejected"] as const;

export async function PATCH(req: Request) {
  try {
    if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" && body.id.trim() ? body.id.trim() : undefined;
    const code = typeof body?.code === "string" && body.code.trim() ? body.code.trim() : undefined;
    const payment_status = body?.payment_status;
    const order_status = body?.order_status;
    if (!id && !code) return NextResponse.json({ error: "id atau code wajib diisi." }, { status: 400 });
    if (payment_status !== undefined && !(paymentStatuses as readonly string[]).includes(payment_status)) return NextResponse.json({ error: "payment_status tidak valid." }, { status: 400 });
    if (order_status !== undefined && !(orderStatuses as readonly string[]).includes(order_status)) return NextResponse.json({ error: "order_status tidak valid." }, { status: 400 });
    // Selesai hanya lewat konfirmasi dua arah (pembeli + owner).
    if (order_status === "completed") return NextResponse.json({ error: "Pesanan selesai hanya bila pembeli dan owner sama-sama menekan Selesai." }, { status: 400 });
    if (payment_status === undefined && order_status === undefined) return NextResponse.json({ error: "Tidak ada status yang diubah." }, { status: 400 });
    const updates: Record<string, string> = {};
    if (payment_status !== undefined) updates.payment_status = payment_status;
    if (order_status !== undefined) {
      updates.order_status = order_status;
      if (order_status === "completed" && payment_status === undefined) updates.payment_status = "paid";
      if (order_status === "rejected" && payment_status === undefined) updates.payment_status = "failed";
    }
    let query = adminSupabase().from("orders").update(updates).select("id,order_code,payment_status,order_status,gift_recipient_id,gift_recipient_name,user_id,customer_name");
    if (id) query = query.eq("id", id);
    else query = query.eq("order_code", code!);
    const { data, error } = await query.single();
    if (error || !data) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    // Hadiah produk dibayar → umumkan di room Nobar (muncul di chat + bubble).
    if ((data as { payment_status: string }).payment_status === "paid" && (data as { gift_recipient_id: string | null }).gift_recipient_id) {
      try {
        const d = data as { id: string; order_code: string; gift_recipient_id: string; gift_recipient_name: string; user_id: string; customer_name: string };
        const { data: items } = await adminSupabase().from("order_items").select("product_name").eq("order_id", d.id).limit(1);
        const productName = (items?.[0] as { product_name?: string } | undefined)?.product_name || "produk";
        await adminSupabase().from("nobar_messages").insert({
          user_id: d.user_id,
          name: d.customer_name,
          message: `mengirim 🛍️ ${productName} ke ${d.gift_recipient_name} 🎁 (hadiah sudah dibayar!)`,
        });
      } catch {}
    }
    return NextResponse.json({ ok: true, order: data });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memperbarui status pesanan." }, { status: 500 });
  }
}

// DELETE: hapus riwayat pesanan (owner saja). Menghapus pesanan beserta
// item, pembayaran, hadiah produk terkait, dan file bukti bayar.
// Permanen — tidak bisa dikembalikan.
export async function DELETE(req: Request) {
  try {
    if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" && body.id.trim() ? body.id.trim() : undefined;
    const code = typeof body?.code === "string" && body.code.trim() ? body.code.trim() : undefined;
    if (!id && !code) return NextResponse.json({ error: "id atau code wajib diisi." }, { status: 400 });
    const db = adminSupabase();
    let q = db.from("orders").select("id,order_code,payment_proof_path");
    if (id) q = q.eq("id", id);
    else q = q.eq("order_code", code!);
    const { data: order, error: findErr } = await q.single();
    if (findErr || !order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    const o = order as { id: string; order_code: string; payment_proof_path: string | null };
    // Hapus data terkait dulu: item, pembayaran, hadiah produk.
    await db.from("order_items").delete().eq("order_id", o.id);
    await db.from("payments").delete().eq("order_id", o.id);
    await db.from("gifts").delete().eq("order_code", o.order_code);
    // Hapus file bukti bayar (best-effort).
    if (o.payment_proof_path) {
      try { await db.storage.from("payment-proofs").remove([o.payment_proof_path]); } catch {}
    }
    const { error: delErr } = await db.from("orders").delete().eq("id", o.id);
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted_code: o.order_code });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal menghapus pesanan." }, { status: 500 });
  }
}
