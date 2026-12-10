// API Teman — POST /api/friends/respond { request_id, accept }:
// terima/tolak permintaan teman yang masuk ke kita.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const requestId = typeof body?.request_id === "string" ? body.request_id : "";
  const accept = body?.accept === true;
  if (!requestId) return NextResponse.json({ error: "request_id wajib diisi." }, { status: 400 });
  const db = adminSupabase();
  const { data: row, error } = await db
    .from("friends")
    .select("id,user_id,friend_id,status")
    .eq("id", requestId)
    .maybeSingle();
  if (error || !row) return NextResponse.json({ error: "Permintaan tidak ditemukan." }, { status: 404 });
  const r = row as { id: string; user_id: string; friend_id: string; status: string };
  if (r.friend_id !== user.id) return NextResponse.json({ error: "Permintaan ini bukan untukmu." }, { status: 403 });
  if (r.status !== "pending") return NextResponse.json({ error: "Permintaan ini sudah diproses." }, { status: 400 });
  if (accept) {
    const { error: updErr } = await db.from("friends").update({ status: "accepted" }).eq("id", r.id);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    return NextResponse.json({ ok: true, accepted: true });
  }
  const { error: delErr } = await db.from("friends").delete().eq("id", r.id);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, accepted: false });
}
