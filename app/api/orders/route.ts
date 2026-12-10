// Buat pesanan — SATU pesanan untuk seluruh keranjang (multi-item).
// Tamu boleh checkout tanpa login: pesanan diikat guest_id (localStorage)
// dan/atau user_id bila login. Format kode dipertahankan:
// MYO-YYYYMMDD-XXXXXX.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { notifyOwner } from "@/lib/owner-notify";
import { getOwnerUserId } from "@/lib/owner-notify";
import { postOwnerGreeting } from "@/lib/public-greeting";
import { rupiahToCoins } from "@/lib/coins";
import { z } from "zod";

const itemSchema = z.object({ product_id: z.string().uuid(), qty: z.coerce.number().int().min(1).max(99).default(1) });
const jsonSchema = z.object({
  items: z.array(itemSchema).min(1).max(50),
  customer_name: z.string().min(2),
  customer_email: z.string().email(),
  whatsapp: z.string().optional(),
  payment_method: z.enum(["dana", "saldo"]),
  guest_id: z.string().max(100).optional(),
});
// Jalur lama (form-data satu produk) dipertahankan untuk kompatibilitas.
const formSchema = z.object({
  product_id: z.string().uuid(),
  customer_name: z.string().min(2),
  customer_email: z.string().email(),
  whatsapp: z.string().optional(),
  payment_method: z.enum(["dana", "saldo"]),
  qty: z.coerce.number().int().min(1).optional().default(1),
  user_id: z.string().uuid().optional(),
  guest_id: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let items: { product_id: string; qty: number }[];
    let customer_name: string;
    let customer_email: string;
    let whatsapp: string | undefined;
    let payment_method: "dana" | "saldo";
    let guest_id: string | undefined;
    let claimedUserId: string | undefined;

    if (contentType.includes("application/json")) {
      const parsed = jsonSchema.safeParse(await req.json().catch(() => null));
      if (!parsed.success) return NextResponse.json({ error: "Data checkout tidak valid." }, { status: 400 });
      items = parsed.data.items;
      ({ customer_name, customer_email, whatsapp, payment_method, guest_id } = parsed.data);
    } else {
      const form = await req.formData();
      const parsed = formSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) return NextResponse.json({ error: "Data checkout tidak valid." }, { status: 400 });
      items = [{ product_id: parsed.data.product_id, qty: parsed.data.qty }];
      ({ customer_name, customer_email, whatsapp, payment_method, guest_id } = parsed.data);
      claimedUserId = parsed.data.user_id;
    }

    // user_id diambil dari sesi server (Bearer/cookie), BUKAN dari body —
    // body hanya dipakai sebagai fallback lama dan dicek kecocokannya.
    const sessionUser = await getAuthUser(req);
    const finalUserId = sessionUser ? sessionUser.id : undefined;
    void claimedUserId; // klaim user_id dari body diabaikan: sesi yang menentukan.

    const db = adminSupabase();
    const ids = [...new Set(items.map((i) => i.product_id))];
    const { data: products, error: pe } = await db
      .from("products")
      .select("id,name,price,is_published")
      .in("id", ids);
    if (pe || !products) return NextResponse.json({ error: "Produk tidak tersedia." }, { status: 404 });
    const byId = new Map(products.map((p) => [p.id, p]));
    const lines: { product_id: string; product_name: string; quantity: number; unit_price: number; line_total: number }[] = [];
    for (const item of items) {
      const p = byId.get(item.product_id) as { id: string; name: string; price: number; is_published: boolean } | undefined;
      if (!p || !p.is_published) return NextResponse.json({ error: "Ada produk yang tidak tersedia." }, { status: 404 });
      lines.push({ product_id: p.id, product_name: p.name, quantity: item.qty, unit_price: Number(p.price), line_total: Number(p.price) * item.qty });
    }
    const total = lines.reduce((s, l) => s + l.line_total, 0);
    const orderCode = `MYO-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const orderRow: Record<string, unknown> = {
      order_code: orderCode,
      customer_name,
      customer_email,
      whatsapp: whatsapp || null,
      total_amount: total,
      payment_status: "pending",
      order_status: "pending_payment",
      payment_method,
    };
    if (finalUserId) orderRow.user_id = finalUserId;
    if (guest_id) orderRow.guest_id = guest_id;

    let { data: order, error } = await db.from("orders").insert(orderRow).select().single();
    if (error && (finalUserId || guest_id)) {
      // Kolom user_id/guest_id mungkin belum ada di database live (migrasi
      // tahap 2 belum dijalankan): ulangi tanpa kolom-kolom itu.
      delete orderRow.user_id;
      delete orderRow.guest_id;
      ({ data: order, error } = await db.from("orders").insert(orderRow).select().single());
    }
    if (error || !order) throw error ?? new Error("Gagal membuat pesanan.");
    const { error: itemError } = await db.from("order_items").insert(
      lines.map((l) => ({ order_id: order.id, ...l }))
    );
    if (itemError) throw itemError;
    // Bayar pakai coin: potong saldo dulu (atomik). Gagal -> pesanan dihapus.
    let paymentStatus = "pending";
    if (payment_method === "saldo") {
      if (!finalUserId) {
        await db.from("order_items").delete().eq("order_id", order.id);
        await db.from("orders").delete().eq("id", order.id);
        return NextResponse.json({ error: "Login dulu untuk bayar pakai coin." }, { status: 401 });
      }
      const coins = rupiahToCoins(total);
      const { data: spent, error: spendErr } = await db.rpc("spend_wallet", {
        p_user_id: finalUserId,
        p_amount: coins,
        p_type: "purchase",
        p_description: `Beli ${lines.map((l) => l.product_name).join(", ")}`,
        p_reference: orderCode,
      });
      if (spendErr) throw spendErr;
      if (spent !== true) {
        await db.from("order_items").delete().eq("order_id", order.id);
        await db.from("orders").delete().eq("id", order.id);
        return NextResponse.json({ error: `Coin tidak cukup. Total ${coins.toLocaleString("id-ID")} 🪙 — isi coin dulu ya.` }, { status: 400 });
      }
      paymentStatus = "paid";
      await db.from("orders").update({ payment_status: "paid", order_status: "processing" }).eq("id", order.id);
    }
    await db.from("payments").insert({ order_id: order.id, provider: payment_method, status: paymentStatus, amount: total });

    // Beri tahu owner (lonceng dashboard): ada pesanan baru.
    // Best-effort: notifikasi TIDAK BOLEH menggagalkan pesanan yang sudah
    // terbuat — kegagalan di sini ditelan supaya respons tetap 201.
    try {
      await notifyOwner({
        type: "order",
        title: "Pesanan baru",
        body: `${order.order_code} · Rp${total.toLocaleString("id-ID")} · ${customer_name}`,
        link: "/owner",
      });
    } catch {}

    // Sambutan otomatis di Chat Publik dari akun owner (bukan order owner).
    try {
      const ownerId = await getOwnerUserId();
      if (!finalUserId || finalUserId !== ownerId) {
        const names = lines.map((l) => l.product_name).join(", ");
        const shown = names.length > 80 ? `${names.slice(0, 80)}…` : names;
        await postOwnerGreeting(`🛍️ ${customer_name} baru saja order ${shown}! Terima kasih ya~ ♡`);
      }
    } catch {}

    const wantsJson = (req.headers.get("accept") || "").includes("application/json") || contentType.includes("application/json");
    if (wantsJson) return NextResponse.json({ code: order.order_code }, { status: 201 });
    return NextResponse.redirect(new URL(`/orders/${order.order_code}`, req.url), 303);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Pesanan gagal dibuat. Periksa konfigurasi database." }, { status: 500 });
  }
}

// GET /api/orders?mine=1 — pesanan milik sesi login (user_id/email) atau
// tamu (?guest_id=...). Dipakai halaman Pesanan tanpa login wajib.
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    if (url.searchParams.get("mine") !== "1") return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    const user = await getAuthUser(req);
    const guestId = url.searchParams.get("guest_id") ?? undefined;
    if (!user && !guestId) return NextResponse.json({ orders: [] });
    const db = adminSupabase();
    let q = db.from("orders").select("id,order_code,total_amount,order_status,payment_status,created_at,order_items(product_name,quantity)").order("created_at", { ascending: false }).limit(50);
    if (user) q = q.or(`user_id.eq.${user.id},customer_email.eq.${user.email ?? ""}`);
    else if (guestId) q = q.eq("guest_id", guestId);
    const { data, error } = await q;
    if (error) {
      // Kolom guest_id mungkin belum ada: fallback ke email saja.
      if (user?.email) {
        const retry = await db.from("orders").select("id,order_code,total_amount,order_status,payment_status,created_at,order_items(product_name,quantity)").eq("customer_email", user.email).order("created_at", { ascending: false }).limit(50);
        if (!retry.error) return NextResponse.json({ orders: retry.data ?? [] });
      }
      throw error;
    }
    return NextResponse.json({ orders: data ?? [] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memuat pesanan." }, { status: 500 });
  }
}
