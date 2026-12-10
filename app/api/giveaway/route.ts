// API Giveaway — GET: status giveaway terbaru + peserta + pemenang.
// POST: ikut giveaway (WAJIB login akun pembeli, 1 akun = 1 entri).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";

function normalizeWa(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  return digits;
}

export async function GET(req: Request) {
  const supabase = adminSupabase();
  const { data: giveaway, error } = await supabase
    .from("giveaways")
    .select("id,title,prizes,status,created_at,drawn_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!giveaway) return NextResponse.json({ giveaway: null });

  const { data: entries } = await supabase
    .from("giveaway_entries")
    .select("id,name,created_at")
    .eq("giveaway_id", giveaway.id)
    .order("created_at", { ascending: true });
  const { data: winners } = await supabase
    .from("giveaway_winners")
    .select("id,prize_label,prize_slot,entry_id")
    .eq("giveaway_id", giveaway.id)
    .order("prize_slot", { ascending: true });

  const user = await getAuthUser(req);
  const isOwner = (await getOwnerUser(req)) !== null;
  const entryById = new Map((entries ?? []).map((e) => [e.id as string, e]));
  let joined = false;
  if (user) {
    const { data: mine } = await supabase
      .from("giveaway_entries")
      .select("id")
      .eq("giveaway_id", giveaway.id)
      .eq("user_id", user.id)
      .maybeSingle();
    joined = !!mine;
  }

  // Nomor WA pemenang hanya terlihat oleh owner (untuk menghubungi pemenang).
  let winnerList: Record<string, unknown>[] = (winners ?? []).map((w) => {
    const entry = entryById.get(w.entry_id as string);
    return { prize_label: w.prize_label, prize_slot: w.prize_slot, name: entry?.name ?? "?" };
  });
  if (isOwner && winnerList.length) {
    const entryIds = (winners ?? []).map((w) => w.entry_id as string);
    const { data: winnerEntries } = await supabase
      .from("giveaway_entries")
      .select("id,whatsapp")
      .in("id", entryIds);
    const waById = new Map((winnerEntries ?? []).map((e) => [e.id as string, e.whatsapp as string]));
    winnerList = (winners ?? []).map((w) => {
      const entry = entryById.get(w.entry_id as string);
      return { prize_label: w.prize_label, prize_slot: w.prize_slot, name: entry?.name ?? "?", whatsapp: waById.get(w.entry_id as string) ?? null };
    });
  }

  return NextResponse.json({
    giveaway: { id: giveaway.id, title: giveaway.title, prizes: giveaway.prizes, status: giveaway.status, drawn_at: giveaway.drawn_at },
    entries: (entries ?? []).map((e) => ({ id: e.id, name: e.name })),
    count: (entries ?? []).length,
    winners: winnerList,
    isOwner,
    loggedIn: !!user,
    joined,
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk ikut giveaway." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const whatsappRaw = typeof body?.whatsapp === "string" ? body.whatsapp.trim() : "";
  const whatsapp = normalizeWa(whatsappRaw);
  if (name.length < 2) return NextResponse.json({ error: "Isi namamu dulu ya." }, { status: 400 });
  if (whatsapp.length < 9) return NextResponse.json({ error: "Nomor WhatsApp tidak valid." }, { status: 400 });

  const supabase = adminSupabase();
  const { data: giveaway, error } = await supabase
    .from("giveaways")
    .select("id,status")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!giveaway || giveaway.status !== "open") return NextResponse.json({ error: "Giveaway sudah ditutup atau sudah diundi." }, { status: 400 });

  const { data: existing } = await supabase
    .from("giveaway_entries")
    .select("id")
    .eq("giveaway_id", giveaway.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing) return NextResponse.json({ error: "Kamu sudah ikut giveaway ini. Semoga beruntung!" }, { status: 409 });

  const { error: insertError } = await supabase
    .from("giveaway_entries")
    .insert({ giveaway_id: giveaway.id, user_id: user.id, name, whatsapp });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
