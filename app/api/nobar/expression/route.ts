// API Nobar ekspresi owner — POST: ganti ekspresi karakter owner.
// Cuma owner yang bisa; ekspresi disimpan di nobar_presence supaya semua
// penonton di room melihat wajah yang sama. Validasi ke daftar resmi.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";
import { OWNER_EXPRESSIONS } from "@/lib/nobar";

export async function POST(req: Request) {
  const owner = await getOwnerUser(req);
  if (!owner) return NextResponse.json({ error: "Hanya owner yang bisa ganti ekspresi." }, { status: 403 });
  const body = await req.json().catch(() => null);
  const expression = typeof body?.expression === "string" ? body.expression : "";
  if (!(OWNER_EXPRESSIONS as readonly string[]).includes(expression)) {
    return NextResponse.json({ error: "Ekspresi tidak dikenal." }, { status: 400 });
  }
  const supabase = adminSupabase();
  const { data: pres } = await supabase.from("nobar_presence").select("user_id").eq("user_id", owner.id).maybeSingle();
  if (!pres) return NextResponse.json({ error: "Gabung nobar dulu sebelum ganti ekspresi." }, { status: 400 });
  const { error } = await supabase.from("nobar_presence").update({ expression }).eq("user_id", owner.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, expression });
}
