// API Nobar gacha — POST: roll ulang karakter pixel (1-49, gratis).
// Hasilnya disimpan sebagai karakter si pengguna.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { charUrl } from "@/lib/nobar";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk gacha karakter." }, { status: 401 });
  const supabase = adminSupabase();
  const { data: existing } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
  const current = (existing?.character_idx as number) ?? null;
  let idx = 1 + Math.floor(Math.random() * 49);
  if (current !== null && idx === current) idx = (idx % 49) + 1;
  const { error } = await supabase
    .from("user_characters")
    .upsert({ user_id: user.id, character_idx: idx, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await supabase.from("nobar_presence").update({ character_idx: idx }).eq("user_id", user.id);
  return NextResponse.json({ ok: true, character_idx: idx, char_url: charUrl(idx) });
}
