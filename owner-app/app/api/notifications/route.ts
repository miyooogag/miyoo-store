// Notifikasi web (di dalam web saja, bukan push HP).
// GET  /api/notifications?user_id=...&guest_id=... — baris broadcast
//      (recipient NULL = untuk semua) + baris yang cocok dengan user/guest.
//      Klien memfilter yang sudah dibaca; broadcast dibaca via localStorage.
// POST /api/notifications/read — tandai baris TERTARGET sudah dibaca
//      (update is_read via service-role). Broadcast tidak di-update di DB;
//      klien menyimpan id broadcast yang dibaca di localStorage — lihat
//      components/NotificationBell.tsx (didokumentasikan di sana juga).
// Insert notifikasi HANYA dari server (route owner produk & owner chat).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { z } from "zod";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const user = await getAuthUser(req);
    const guestId = url.searchParams.get("guest_id") ?? undefined;
    const userId = user?.id ?? url.searchParams.get("user_id") ?? undefined;
    // Jangan percaya user_id dari query bila ada sesi login yang berbeda.
    const effectiveUserId = user ? user.id : userId;
    const db = adminSupabase();
    let q = db.from("notifications").select("id,recipient_user_id,recipient_guest_id,type,title,body,link,is_read,created_at").order("created_at", { ascending: false }).limit(50);
    if (effectiveUserId && guestId) q = q.or(`recipient_user_id.is.null,recipient_user_id.eq.${effectiveUserId},recipient_guest_id.eq.${guestId}`);
    else if (effectiveUserId) q = q.or(`recipient_user_id.is.null,recipient_user_id.eq.${effectiveUserId}`);
    else if (guestId) q = q.or(`recipient_user_id.is.null,recipient_guest_id.eq.${guestId}`);
    else q = q.is("recipient_user_id", null).is("recipient_guest_id", null);
    const { data, error } = await q;
    if (error) throw error;
    // Broadcast = kedua recipient NULL. Targeted guest tanpa user_id ikut.
    const rows = (data ?? []).filter((n) => {
      const isBroadcast = !n.recipient_user_id && !n.recipient_guest_id;
      if (isBroadcast) return true;
      if (effectiveUserId && n.recipient_user_id === effectiveUserId) return true;
      if (guestId && n.recipient_guest_id === guestId) return true;
      return false;
    });
    return NextResponse.json({ notifications: rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memuat notifikasi." }, { status: 500 });
  }
}

const readSchema = z.object({ ids: z.array(z.string().uuid()).max(50) });

export async function POST(req: Request) {
  try {
    const parsed = readSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    const user = await getAuthUser(req);
    const guestId = new URL(req.url).searchParams.get("guest_id") ?? undefined;
    const db = adminSupabase();
    // Hanya baris tertarget milik pemanggil yang boleh ditandai dibaca;
    // broadcast (recipient NULL) tidak pernah di-update di DB.
    let q = db.from("notifications").update({ is_read: true }).in("id", parsed.data.ids).not("recipient_user_id", "is", null);
    if (user) q = q.eq("recipient_user_id", user.id);
    else if (guestId) q = q.eq("recipient_guest_id", guestId);
    else return NextResponse.json({ ok: true, updated: 0 });
    const { error } = await q;
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal menandai notifikasi." }, { status: 500 });
  }
}
