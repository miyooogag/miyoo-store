// API Nobar state — POST: ganti video / play / pause / seek.
// Login wajib; semua penonton yang login boleh mengendalikan (room santai).
// Body: { video?: string (link YouTube atau ID 11 karakter), is_playing?: boolean, position?: number }
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { extractVideoId } from "@/lib/nobar";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk mengendalikan nobar." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), set_by: user.id };
  if (typeof body.video === "string" && body.video.trim()) {
    const id = extractVideoId(body.video);
    if (!id) return NextResponse.json({ error: "Link YouTube tidak valid. Tempel link video YouTube atau ID-nya." }, { status: 400 });
    patch.video_id = id;
    patch.position = 0;
    patch.is_playing = true;
  }
  if (typeof body.is_playing === "boolean") patch.is_playing = body.is_playing;
  if (typeof body.position === "number" && Number.isFinite(body.position) && body.position >= 0) patch.position = body.position;
  const supabase = adminSupabase();
  const { error } = await supabase.from("nobar_room").update(patch).eq("id", "main");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
