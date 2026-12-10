// API moderasi Testimoni — POST: owner menyetujui atau menolak testimoni.
// Setuju: is_approved = true (tampil publik). Tolak: baris dihapus.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  if ((await getOwnerUser(req)) === null) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const approved = body?.approved === true;
  if (!id) return NextResponse.json({ error: "ID testimoni tidak ada." }, { status: 400 });

  const supabase = adminSupabase();
  if (approved) {
    const { error } = await supabase.from("testimonials").update({ is_approved: true }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
