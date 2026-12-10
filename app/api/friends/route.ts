// API Teman — GET /api/friends: teman, permintaan masuk/keluar, dan
// rekomendasi teman (akun yang pernah login, belum jadi teman).
// Nama + foto diambil dari profil Auth (display_name + avatar_url).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { getOwnerUserId } from "@/lib/owner-notify";

type PublicUser = { id: string; name: string; avatar_url: string | null; is_owner: boolean; joined_at: string };

function toPublicUser(u: {
  id: string; email?: string | null; created_at: string;
  user_metadata?: Record<string, unknown>;
}, ownerId: string | null): PublicUser {
  const meta = u.user_metadata ?? {};
  const raw = ((meta.display_name_raw as string) || (meta.display_name as string) || "").trim();
  const av = (meta.avatar_url as string) || "";
  return {
    id: u.id,
    name: raw || (u.email ? u.email.split("@")[0] : "Pembeli"),
    avatar_url: av && !av.startsWith("data:") ? av : null,
    is_owner: ownerId !== null && u.id === ownerId,
    joined_at: u.created_at,
  };
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const db = adminSupabase();
  const ownerId = await getOwnerUserId();
  const { data: rows, error } = await db
    .from("friends")
    .select("id,user_id,friend_id,status,created_at")
    .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: listed } = await db.auth.admin.listUsers({ perPage: 100 });
  const byId = new Map<string, PublicUser>();
  for (const u of listed?.users ?? []) {
    byId.set(u.id, toPublicUser(u as never, ownerId));
  }
  const me = user.id;
  const related = new Set<string>();
  const friends: (PublicUser & { since: string })[] = [];
  const incoming: { id: string; user: PublicUser; created_at: string }[] = [];
  const outgoing: { id: string; user: PublicUser; created_at: string }[] = [];
  for (const r of (rows ?? []) as { id: string; user_id: string; friend_id: string; status: string; created_at: string }[]) {
    const otherId = r.user_id === me ? r.friend_id : r.user_id;
    const other = byId.get(otherId);
    if (!other) continue;
    related.add(otherId);
    if (r.status === "accepted") {
      if (!friends.some((f) => f.id === otherId)) friends.push({ ...other, since: r.created_at });
    } else if (r.friend_id === me) {
      incoming.push({ id: r.id, user: other, created_at: r.created_at });
    } else {
      outgoing.push({ id: r.id, user: other, created_at: r.created_at });
    }
  }
  // Rekomendasi: akun yang pernah login (last_sign_in_at ada), bukan diri
  // sendiri, belum berteman / belum ada permintaan. Terbaru dulu, maks 12.
  const recommendations = (listed?.users ?? [])
    .filter((u) => {
      const lu = u as { id: string; last_sign_in_at?: string | null };
      return lu.id !== me && !!lu.last_sign_in_at && !related.has(lu.id);
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 12)
    .map((u) => toPublicUser(u as never, ownerId));
  return NextResponse.json({ friends, incoming, outgoing, recommendations });
}
