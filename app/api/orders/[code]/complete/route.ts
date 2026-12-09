// POST /api/orders/[code]/complete — konfirmasi Selesai dua arah.
// Pesanan baru berstatus "completed" kalau PEMBELI dan OWNER sama-sama
// menekan Selesai. Satu pihak saja belum cukup.
// - Owner (login akun owner) -> owner_completed = true
// - Pembeli login (order.user_id cocok) atau tamu (guest_id cocok) ->
//   buyer_completed = true
// - Kalau keduanya true -> order_status = "completed".
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, isOwnerEmail } from "@/lib/auth-server";

export async function POST(req: Request) {
  try {
    // URL: /api/orders/[code]/complete -> kode pesanan adalah segmen ke-2 terakhir.
    const parts = new URL(req.url).pathname.split("/").filter(Boolean);
    const code = parts[parts.length - 2] ?? "";
    if (!code) return NextResponse.json({ error: "Kode pesanan tidak ditemukan." }, { status: 404 });
    const body = await req.json().catch(() => null) as { guest_id?: string } | null;
    const guestId = typeof body?.guest_id === "string" ? body.guest_id : undefined;
    const user = await getAuthUser(req);
    const db = adminSupabase();
    const { data: order, error } = await db
      .from("orders")
      .select("id,order_code,user_id,guest_id,order_status,buyer_completed,owner_completed")
      .eq("order_code", code)
      .single();
    if (error || !order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });

    const isOwner = user !== null && isOwnerEmail(user.email);
    const isBuyer =
      (user !== null && order.user_id !== null && order.user_id === user.id) ||
      (guestId !== undefined && order.guest_id !== null && order.guest_id === guestId);
    if (!isOwner && !isBuyer) return NextResponse.json({ error: "Kamu tidak bisa mengonfirmasi pesanan ini." }, { status: 403 });

    if (order.order_status === "completed") {
      return NextResponse.json({ ok: true, buyer_completed: true, owner_completed: true, order_status: "completed" });
    }
    if (order.order_status !== "processing") {
      return NextResponse.json({ error: "Pesanan ini belum bisa diselesaikan." }, { status: 400 });
    }

    const buyerCompleted = Boolean(order.buyer_completed) || isBuyer;
    const ownerCompleted = Boolean(order.owner_completed) || isOwner;
    const updates: Record<string, unknown> = {
      buyer_completed: buyerCompleted,
      owner_completed: ownerCompleted,
    };
    if (buyerCompleted && ownerCompleted) updates.order_status = "completed";
    const { error: updErr } = await db.from("orders").update(updates).eq("id", order.id);
    if (updErr) throw updErr;
    return NextResponse.json({ ok: true, buyer_completed: buyerCompleted, owner_completed: ownerCompleted, order_status: buyerCompleted && ownerCompleted ? "completed" : "processing" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengonfirmasi Selesai." }, { status: 500 });
  }
}
