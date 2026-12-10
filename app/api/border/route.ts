// API Border Eksklusif — GET: status border user (punya/belum, progress belanja).
// POST: klaim border (WAJIB login; butuh >= 10 pesanan paid, owner langsung lolos).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";

const REQUIRED_PURCHASES = 10;

async function borderStatus(req: Request) {
  const user = await getAuthUser(req);
  const isOwner = (await getOwnerUser(req)) !== null;
  if (!user) return { user: null, isOwner, hasBorder: false, purchases: 0, canClaim: false, equippedBorderKey: null as string | null };
  const supabase = adminSupabase();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("payment_status", "paid");
  const purchases = count ?? 0;
  const { data: row } = await supabase
    .from("avatar_borders")
    .select("id")
    .eq("user_id", user.id)
    .eq("border_key", "eksklusif")
    .maybeSingle();
  const hasBorder = isOwner || !!row;
  const { data: equipped } = await supabase
    .from("avatar_borders")
    .select("border_key")
    .eq("user_id", user.id)
    .eq("is_equipped", true)
    .maybeSingle();
  return {
    user,
    isOwner,
    hasBorder,
    purchases,
    canClaim: hasBorder || purchases >= REQUIRED_PURCHASES,
    equippedBorderKey: ((equipped as { border_key: string } | null)?.border_key ?? null) as string | null,
  };
}

export async function GET(req: Request) {
  const s = await borderStatus(req);
  return NextResponse.json({
    loggedIn: !!s.user,
    isOwner: s.isOwner,
    hasBorder: s.hasBorder,
    purchases: s.purchases,
    required: REQUIRED_PURCHASES,
    canClaim: s.canClaim,
    equipped_border_key: s.equippedBorderKey,
  });
}

export async function POST(req: Request) {
  const s = await borderStatus(req);
  if (!s.user) return NextResponse.json({ error: "Login dulu untuk klaim border." }, { status: 401 });
  if (s.hasBorder) return NextResponse.json({ ok: true, message: "Kamu sudah punya border eksklusif ini!" });
  if (!s.canClaim) {
    return NextResponse.json(
      { error: `Belum bisa klaim — kamu baru ${s.purchases}/${REQUIRED_PURCHASES} pembelian. Belanja ${REQUIRED_PURCHASES - s.purchases}x lagi ya!` },
      { status: 403 }
    );
  }
  const supabase = adminSupabase();
  const { error } = await supabase.from("avatar_borders").upsert(
    { user_id: s.user.id, border_key: "eksklusif" },
    { onConflict: "user_id,border_key" }
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Border eksklusif yang diklaim langsung terpasang (lepas border lain).
  await supabase.from("avatar_borders").update({ is_equipped: false }).eq("user_id", s.user.id);
  await supabase.from("avatar_borders").update({ is_equipped: true }).eq("user_id", s.user.id).eq("border_key", "eksklusif");
  return NextResponse.json({ ok: true, message: "Border eksklusif berhasil diklaim! Sekarang avatar kamu berapi-api." });
}
