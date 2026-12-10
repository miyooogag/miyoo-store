// API Teman — POST /api/friends/remove { friend_id }: hapus pertemanan
// (berhenti berteman). Boleh dilakukan salah satu pihak.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const friendId = typeof body?.friend_id === "string" ? body.friend_id : "";
  if (!friendId) return NextResponse.json({ error: "friend_id wajib diisi." }, { status: 400 });
  const db = adminSupabase();
  const { error } = await db
    .from("friends")
    .delete()
    .eq("status", "accepted")
    .or(`and(user_id.eq.${user.id},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${user.id})`);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
