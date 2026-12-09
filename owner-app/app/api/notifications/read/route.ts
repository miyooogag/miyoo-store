// POST /api/notifications/read — tandai baris TERTARGET sudah dibaca
// (update is_read via service-role). Sama seperti POST /api/notifications,
// tapi di path yang dipakai NotificationBell. Broadcast tidak di-update
// di DB; klien menyimpan id broadcast yang dibaca di localStorage.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { z } from "zod";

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
