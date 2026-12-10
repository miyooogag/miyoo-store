// API Nobar — GET: status room + kursi (penonton aktif) + pesan chat + karakterku.
// Membersihkan pesan > 3 jam dan penonton yang > 60 detik tanpa heartbeat.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";
import { getOwnerUserId } from "@/lib/owner-notify";
import { charUrl, OWNER_CHAR_URL } from "@/lib/nobar";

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
    .select("user_id,name,character_idx,avatar_url,first_seen,last_seen")
    .order("first_seen", { ascending: true })
    .limit(MAX_SEATS);
  const { data: msgs } = await supabase
    .from("nobar_messages")
    .select("id,user_id,name,message,gif_url,created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  const user = await getAuthUser(req);
  const isOwner = (await getOwnerUser(req)) !== null;
  const ownerId = await getOwnerUserId();
  let myCharacter: number | null = null;
  if (user) {
    const { data } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
    myCharacter = (data?.character_idx as number) ?? null;
  }
  return NextResponse.json({
    room: room
      ? { video_id: (room.video_id as string) || null, is_playing: !!room.is_playing, position: Number(room.position) || 0, updated_at: room.updated_at }
      : { video_id: null, is_playing: false, position: 0, updated_at: null },
    seats: (presence ?? []).map((p) => {
      const isOwnerSeat = ownerId !== null && p.user_id === ownerId;
      return {
        user_id: p.user_id,
        name: p.name,
        character_idx: isOwnerSeat ? 0 : (p.character_idx as number),
        char_url: isOwnerSeat ? OWNER_CHAR_URL : charUrl(p.character_idx as number),
        avatar_url: (p.avatar_url as string) || null,
        is_owner: isOwnerSeat,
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
    },
  });
}
