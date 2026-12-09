// Chat di dalam aplikasi — semua akses data lewat API route (service-role)
// supaya tidak bergantung pada kebijakan RLS tabel chat yang mungkin belum
// lengkap. Tamu memakai guest_id; pembeli login memakai user_id.
// GET  /api/chat/conversations — pembeli: percakapannya sendiri;
//        owner: semua percakapan (+ pesan terakhir).
// POST /api/chat/conversations — buat/ambil percakapan (konteks produk/pesanan).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, isOwnerEmail } from "@/lib/auth-server";
import { z } from "zod";

const createSchema = z.object({
  buyer_name: z.string().min(1).max(100).optional(),
  order_code: z.string().max(50).optional(),
  product_slug: z.string().max(100).optional(),
  guest_id: z.string().max(100).optional(),
});

export async function GET(req: Request) {
  try {
    const db = adminSupabase();
    // Validasi token SEKALI saja, lalu turunkan status owner dari user yang
    // sama. Sebelumnya getAuthUser() dipanggil dua kali (sekali langsung,
    // sekali lewat getOwnerUser()) — kalau panggilan kedua gagal sesaat
    // (token kedaluwarsa / gangguan Auth), owner tiba-tiba dianggap bukan
    // owner dan inbox menampilkan daftar kosong.
    const user = await getAuthUser(req);
    const isOwner = user !== null && isOwnerEmail(user.email);
    // Chat dikunci: bukan owner dan belum login -> tidak ada percakapan.
    if (!isOwner && !user) return NextResponse.json({ conversations: [], is_owner: false });
    const url = new URL(req.url);
    const guestId = url.searchParams.get("guest_id") ?? undefined;
    let query = db.from("conversations").select("id,buyer_id,guest_id,buyer_name,order_code,created_at,updated_at").order("updated_at", { ascending: false }).limit(100);
    if (!isOwner) {
      if (user) query = query.or(`buyer_id.eq.${user.id},guest_id.eq.${guestId ?? "___none___"}`);
      else if (guestId) query = query.eq("guest_id", guestId);
      else return NextResponse.json({ conversations: [] });
    }
    const { data, error } = await query;
    if (error) throw error;
    const list = data ?? [];
    // Pesan terakhir tiap percakapan (untuk preview inbox).
    let lastByConv: Record<string, { body: string | null; image_url: string | null; sender_role: string; created_at: string }> = {};
    if (list.length) {
      const ids = list.map((c) => c.id);
      const { data: msgs } = await db.from("chat_messages").select("conversation_id,body,image_url,sender_role,created_at").in("conversation_id", ids).order("created_at", { ascending: false }).limit(500);
      for (const m of msgs ?? []) {
        if (!lastByConv[m.conversation_id]) lastByConv[m.conversation_id] = m;
      }
    }
    // Untuk owner: lengkapi foto profil pembeli dari user_metadata Auth,
    // supaya inbox menampilkan profil pembeli, bukan hanya nama.
    let avatarByConv: Record<string, string | null> = {};
    if (isOwner && list.length) {
      const enriched = await Promise.all(
        list.filter((c) => c.buyer_id).map(async (c) => {
          try {
            const { data: u } = await db.auth.admin.getUserById(c.buyer_id as string);
            const meta = (u?.user?.user_metadata ?? {}) as { avatar_url?: string; display_name?: string };
            const avatar = typeof meta.avatar_url === "string" && !meta.avatar_url.startsWith("data:") ? meta.avatar_url : null;
            return [c.id, avatar] as const;
          } catch {
            return [c.id, null] as const;
          }
        }),
      );
      for (const [id, avatar] of enriched) avatarByConv[id] = avatar;
    }
    return NextResponse.json({ conversations: list.map((c) => ({ ...c, last_message: lastByConv[c.id] ?? null, buyer_avatar: avatarByConv[c.id] ?? null })), is_owner: isOwner });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memuat percakapan." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = createSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    const user = await getAuthUser(req);
    // Chat dikunci: hanya pembeli yang sudah login boleh membuat percakapan.
    if (!user) return NextResponse.json({ error: "Chat hanya untuk pembeli yang sudah login." }, { status: 401 });
    const db = adminSupabase();
    const buyerName = parsed.data.buyer_name ?? user?.email?.split("@")[0] ?? "Pembeli";
    // Cari percakapan yang sudah ada untuk konteks yang sama (hindari duplikat).
    let existing = null;
    if (parsed.data.order_code) {
      const q = db.from("conversations").select("id").eq("order_code", parsed.data.order_code).limit(1);
      const { data } = user ? await q.eq("buyer_id", user.id) : parsed.data.guest_id ? await q.eq("guest_id", parsed.data.guest_id) : await q;
      existing = data?.[0] ?? null;
    }
    if (existing) return NextResponse.json({ id: existing.id });
    const insertRow: Record<string, unknown> = {
      buyer_id: user?.id ?? null,
      guest_id: user ? null : parsed.data.guest_id ?? null,
      buyer_name: buyerName,
      order_code: parsed.data.order_code ?? null,
    };
    const { data, error } = await db.from("conversations").insert(insertRow).select("id").single();
    if (error) throw error;
    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal membuat percakapan." }, { status: 500 });
  }
}
