// API Chat Publik Eksklusif — GET: 20 pesan terakhir (publik, boleh dibaca siapa saja).
// POST: kirim pesan (WAJIB login + punya border eksklusif, atau owner).
// Pesan cuma lewat — tidak ada balasan, tidak ada edit/hapus dari pembeli.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";

export async function GET() {
  const supabase = adminSupabase();
  // Riwayat chat publik otomatis terhapus setelah 3 jam.
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  await supabase.from("public_chat_messages").delete().lt("created_at", cutoff);
  const { data, error } = await supabase
    .from("public_chat_messages")
    .select("id,user_id,name,message,is_owner,avatar_url,created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []).reverse();
  const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))] as string[];
  let bordered = new Set<string>();
  const equippedByUser = new Map<string, string>();
  if (ids.length > 0) {
    const { data: b } = await supabase.from("avatar_borders").select("user_id").in("user_id", ids).eq("border_key", "eksklusif");
    bordered = new Set((b ?? []).map((x) => x.user_id as string));
    // Border yang sedang dipakai tiap pengirim (bisa border toko / eksklusif).
    const { data: eq } = await supabase
      .from("avatar_borders")
      .select("user_id,border_key")
      .in("user_id", ids)
      .eq("is_equipped", true);
    for (const r of (eq ?? []) as { user_id: string; border_key: string }[]) {
      equippedByUser.set(r.user_id, r.border_key);
    }
  }
  return NextResponse.json({
    messages: rows.map((r) => ({
      id: r.id,
      name: r.name,
      message: r.message,
      is_owner: r.is_owner,
      avatar_url: (r.avatar_url as string) || null,
      hasBorder: r.is_owner || bordered.has(r.user_id as string),
      border_key: equippedByUser.get(r.user_id as string) ?? null,
      created_at: r.created_at,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk chat di sini." }, { status: 401 });
  const isOwner = (await getOwnerUser(req)) !== null;
  const supabase = adminSupabase();
  let hasBorder = isOwner;
  if (!hasBorder) {
    const { data } = await supabase
      .from("avatar_borders")
      .select("id")
      .eq("user_id", user.id)
      .eq("border_key", "eksklusif")
      .maybeSingle();
    hasBorder = !!data;
  }
  if (!hasBorder) {
    return NextResponse.json({ error: "Chat publik ini khusus pemilik border eksklusif. Belanja 10x lalu klaim bordernya dulu ya!" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (message.length < 1 || message.length > 200) return NextResponse.json({ error: "Pesan 1 sampai 200 karakter." }, { status: 400 });
  // Nama tampilan + foto profil dari profil Auth (kalau ada), kalau tidak pakai awalan email.
  let name = (user.email ? user.email.split("@")[0] : "Pembeli");
  let avatarUrl: string | null = null;
  try {
    const { data } = await supabase.auth.admin.getUserById(user.id);
    const dn = (data.user?.user_metadata?.display_name as string) || "";
    if (dn.trim()) name = dn.trim();
    // Foto lama yang tersimpan sebagai data URL base64 jangan dipakai lagi.
    const av = (data.user?.user_metadata?.avatar_url as string) || "";
    if (av && !av.startsWith("data:")) avatarUrl = av;
  } catch {}
  const { error } = await supabase.from("public_chat_messages").insert({
    user_id: user.id,
    name,
    message,
    is_owner: isOwner,
    avatar_url: avatarUrl,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
