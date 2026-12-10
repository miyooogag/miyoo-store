// API Toko Border — GET: katalog + border yang dimiliki + yang dipakai + saldo.
// POST {action:"buy", border_key}: beli pakai coin (owner gratis).
// POST {action:"equip", border_key}: pakai border (harus sudah punya; owner bebas).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";
import { BORDERS, findBorder, isKnownBorderKey } from "@/lib/borders";

async function readBalance(supabase: ReturnType<typeof adminSupabase>, userId: string): Promise<number> {
  const { data } = await supabase.from("wallets").select("balance").eq("user_id", userId).maybeSingle();
  return Number((data as { balance: number } | null)?.balance ?? 0);
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const isOwner = (await getOwnerUser(req)) !== null;
  const supabase = adminSupabase();
  const { data: rows } = await supabase
    .from("avatar_borders")
    .select("border_key,is_equipped")
    .eq("user_id", user.id);
  const owned = ((rows ?? []) as { border_key: string; is_equipped: boolean }[]).map((r) => r.border_key);
  const equipped =
    ((rows ?? []) as { border_key: string; is_equipped: boolean }[]).find((r) => r.is_equipped)?.border_key ?? null;
  return NextResponse.json({
    catalog: BORDERS,
    owned,
    equipped,
    balance: await readBalance(supabase, user.id),
    isOwner,
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const isOwner = (await getOwnerUser(req)) !== null;
  const body = await req.json().catch(() => null);
  const action = body?.action;
  const borderKey = typeof body?.border_key === "string" ? body.border_key.trim() : "";
  if (action !== "buy" && action !== "equip") {
    return NextResponse.json({ error: "action harus buy atau equip." }, { status: 400 });
  }
  if (!isKnownBorderKey(borderKey)) {
    return NextResponse.json({ error: "Border tidak ditemukan." }, { status: 400 });
  }
  const supabase = adminSupabase();
  const { data: rows } = await supabase
    .from("avatar_borders")
    .select("border_key,is_equipped")
    .eq("user_id", user.id);
  const owned = new Set(((rows ?? []) as { border_key: string }[]).map((r) => r.border_key));

  if (action === "buy") {
    const border = findBorder(borderKey);
    if (!border) return NextResponse.json({ error: "Border ini tidak bisa dibeli." }, { status: 400 });
    if (owned.has(borderKey)) {
      return NextResponse.json({ ok: true, already: true, balance: await readBalance(supabase, user.id) });
    }
    // Catat dulu (idempotent), lalu potong coin; kalau potong gagal, hapus catatannya.
    const { error: upErr } = await supabase.from("avatar_borders").upsert(
      { user_id: user.id, border_key: borderKey },
      { onConflict: "user_id,border_key" }
    );
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
    if (!isOwner) {
      const { data: spent, error: spendErr } = await supabase.rpc("spend_wallet", {
        p_user_id: user.id,
        p_amount: border.price,
        p_type: "purchase",
        p_description: `Beli border ${border.name}`,
        p_reference: `border:${borderKey}`,
      });
      if (spendErr) {
        await supabase.from("avatar_borders").delete().eq("user_id", user.id).eq("border_key", borderKey);
        return NextResponse.json({ error: spendErr.message }, { status: 500 });
      }
      if (spent !== true) {
        await supabase.from("avatar_borders").delete().eq("user_id", user.id).eq("border_key", borderKey);
        return NextResponse.json(
          { error: `Coin tidak cukup. Border ini butuh ${border.price.toLocaleString("id-ID")} 🪙 — isi coin dulu ya.` },
          { status: 400 }
        );
      }
    }
    return NextResponse.json({
      ok: true,
      owned: [...owned, borderKey],
      balance: await readBalance(supabase, user.id),
    });
  }

  // action === "equip"
  if (!isOwner && !owned.has(borderKey)) {
    return NextResponse.json({ error: "Kamu belum punya border ini. Beli dulu ya!" }, { status: 403 });
  }
  const { error: offErr } = await supabase
    .from("avatar_borders")
    .update({ is_equipped: false })
    .eq("user_id", user.id);
  if (offErr) return NextResponse.json({ error: offErr.message }, { status: 500 });
  const { error: onErr } = await supabase.from("avatar_borders").upsert(
    { user_id: user.id, border_key: borderKey, is_equipped: true },
    { onConflict: "user_id,border_key" }
  );
  if (onErr) return NextResponse.json({ error: onErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, equipped: borderKey });
}
