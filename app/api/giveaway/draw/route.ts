// API undian Giveaway — POST: owner mengundi pemenang secara acak (server-side).
// Satu entri hanya bisa menang sekali. Giveaway lalu berstatus 'drawn'.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

type Prize = { label: string; winners: number };

export async function POST(req: Request) {
  if ((await getOwnerUser(req)) === null) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = adminSupabase();
  const { data: giveaway, error } = await supabase
    .from("giveaways")
    .select("id,prizes,status")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!giveaway || giveaway.status !== "open") return NextResponse.json({ error: "Giveaway sudah diundi atau ditutup." }, { status: 400 });

  const prizes = (giveaway.prizes ?? []) as Prize[];
  const totalNeeded = prizes.reduce((n, p) => n + (Number(p.winners) || 0), 0);
  const { data: entries, error: entriesError } = await supabase
    .from("giveaway_entries")
    .select("id,name,whatsapp")
    .eq("giveaway_id", giveaway.id);
  if (entriesError) return NextResponse.json({ error: entriesError.message }, { status: 500 });
  if ((entries ?? []).length < totalNeeded) {
    return NextResponse.json(
      { error: `Peserta baru ${(entries ?? []).length} orang, butuh ${totalNeeded} orang untuk mengundi.` },
      { status: 400 }
    );
  }

  // Acak server-side: tiap hadiah mengambil pemenang dari sisa peserta yang belum menang.
  const pool = [...(entries ?? [])];
  const picked: { entry_id: string; name: string; whatsapp: string; prize_label: string; prize_slot: number }[] = [];
  let slot = 0;
  for (const prize of prizes) {
    const count = Number(prize.winners) || 0;
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const [entry] = pool.splice(idx, 1);
      picked.push({ entry_id: entry.id as string, name: entry.name as string, whatsapp: entry.whatsapp as string, prize_label: prize.label, prize_slot: slot });
      slot += 1;
    }
  }

  const { error: insertError } = await supabase.from("giveaway_winners").insert(
    picked.map((p) => ({ giveaway_id: giveaway.id, entry_id: p.entry_id, prize_label: p.prize_label, prize_slot: p.prize_slot }))
  );
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
  await supabase.from("giveaways").update({ status: "drawn", drawn_at: new Date().toISOString() }).eq("id", giveaway.id);

  return NextResponse.json({
    ok: true,
    winners: picked.map((p) => ({ prize_label: p.prize_label, prize_slot: p.prize_slot, name: p.name, whatsapp: p.whatsapp })),
  });
}
