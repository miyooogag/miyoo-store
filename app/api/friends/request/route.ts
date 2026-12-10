// API Teman — POST /api/friends/request { friend_id }: kirim permintaan
// teman. Kalau dia sudah mengirim permintaan ke kita, langsung jadi teman.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const friendId = typeof body?.friend_id === "string" ? body.friend_id : "";
  if (!friendId) return NextResponse.json({ error: "friend_id wajib diisi." }, { status: 400 });
  if (friendId === user.id) return NextResponse.json({ error: "Tidak bisa berteman dengan diri sendiri." }, { status: 400 });
  const db = adminSupabase();
  const { data: target } = await db.auth.admin.getUserById(friendId);
  if (!target.user) return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  // Sudah ada permintaan dari dia ke kita? Langsung terima.
  const { data: reverse } = await db
    .from("friends")
    .select("id,status")
    .eq("user_id", friendId)
    .eq("friend_id", user.id)
    .maybeSingle();
  if (reverse) {
    if ((reverse as { status: string }).status === "accepted") {
      return NextResponse.json({ ok: true, accepted: true });
    }
    await db.from("friends").update({ status: "accepted" }).eq("id", (reverse as { id: string }).id);
    return NextResponse.json({ ok: true, accepted: true });
  }
  const { data: existing } = await db
    .from("friends")
    .select("id,status")
    .eq("user_id", user.id)
    .eq("friend_id", friendId)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({
      ok: true,
      accepted: (existing as { status: string }).status === "accepted",
      message: (existing as { status: string }).status === "accepted" ? "Sudah berteman." : "Permintaan sudah dikirim.",
    });
  }
  const { error } = await db.from("friends").insert({ user_id: user.id, friend_id: friendId, status: "pending" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, accepted: false });
}
