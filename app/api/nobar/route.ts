// API Nobar — GET: status room + kursi (penonton aktif) + pesan chat + karakterku.
// Membersihkan pesan > 3 jam dan penonton yang > 60 detik tanpa heartbeat.
// recent_gifts: hadiah emoji 60 detik terakhir (untuk animasi hadiah terbang).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";
import { getOwnerUserId } from "@/lib/owner-notify";
import { charUrl, OWNER_CHAR_URL, ownerExprUrl } from "@/lib/nobar";

const MAX_SEATS = 16;

export async function GET(req: Request) {
  const supabase = adminSupabase();
  const cutoffMsg = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  await supabase.from("nobar_messages").delete().lt("created_at", cutoffMsg);
  const cutoffPresence = new Date(Date.now() - 60 * 1000).toISOString();
  await supabase.from("nobar_presence").delete().lt("last_seen", cutoffPresence);

  const { data: room } = await supabase.from("nobar_room").select("*").eq("id", "main").maybeSingle();
  const { data: presence } = await supabase
    .from("nobar_presence")
    .select("user_id,name,character_idx,avatar_url,expression,first_seen,last_seen")
    .order("first_seen", { ascending: true })
    .limit(MAX_SEATS);
  const { data: msgs } = await supabase
    .from("nobar_messages")
    .select("id,user_id,name,message,gif_url,created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  const cutoffGift = new Date(Date.now() - 60 * 1000).toISOString();
  const { data: gifts } = await supabase
    .from("gifts")
    .select("id,sender_id,sender_name,recipient_id,recipient_name,gift_type,gift_key,gift_label,created_at")
    .eq("gift_type", "emoji")
    .gte("created_at", cutoffGift)
    .order("created_at", { ascending: false })
    .limit(10);

  const user = await getAuthUser(req);
  const isOwner = (await getOwnerUser(req)) !== null;
  const ownerId = await getOwnerUserId();
  let myCharacter: number | null = null;
  let myExpression: string | null = null;
  if (user) {
    const { data } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
    myCharacter = (data?.character_idx as number) ?? null;
    if (isOwner) {
      const { data: pres } = await supabase.from("nobar_presence").select("expression").eq("user_id", user.id).maybeSingle();
      myExpression = (pres?.expression as string) || "normal";
    }
  }
  return NextResponse.json({
    room: room
      ? { video_id: (room.video_id as string) || null, is_playing: !!room.is_playing, position: Number(room.position) || 0, updated_at: room.updated_at }
      : { video_id: null, is_playing: false, position: 0, updated_at: null },
    seats: (presence ?? []).map((p) => {
      const isOwnerSeat = ownerId !== null && p.user_id === ownerId;
      const expression = (p.expression as string) || "normal";
      return {
        user_id: p.user_id,
        name: p.name,
        character_idx: isOwnerSeat ? 0 : (p.character_idx as number),
        char_url: isOwnerSeat ? ownerExprUrl(expression) : charUrl(p.character_idx as number),
        avatar_url: (p.avatar_url as string) || null,
        is_owner: isOwnerSeat,
        expression: isOwnerSeat ? expression : null,
      };
    }),
    messages: (msgs ?? []).reverse().map((m) => ({
      id: m.id,
      user_id: m.user_id,
      name: m.name,
      message: m.message,
      gif_url: (m.gif_url as string) || null,
      created_at: m.created_at,
    })),
    me: {
      loggedIn: !!user,
      isOwner,
      character_idx: isOwner ? 0 : myCharacter,
      char_url: isOwner ? OWNER_CHAR_URL : myCharacter ? charUrl(myCharacter) : null,
      expression: isOwner ? myExpression : null,
    },
    recent_gifts: (gifts ?? []).map((g) => ({
      id: g.id,
      sender_id: g.sender_id,
      sender_name: g.sender_name,
      recipient_id: g.recipient_id,
      recipient_name: g.recipient_name,
      gift_key: g.gift_key,
      gift_label: g.gift_label,
      emoji: (g.gift_label as string).split(" ")[0],
      created_at: g.created_at,
    })),
  });
}
