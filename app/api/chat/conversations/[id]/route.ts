// DELETE /api/chat/conversations/[id] — hapus riwayat chat (percakapan +
// semua pesan & fotonya). Pembeli: hanya percakapannya sendiri (buyer_id
// cocok). Owner: percakapan apa pun.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, isOwnerEmail } from "@/lib/auth-server";

export async function DELETE(req: Request) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Login dulu ya." }, { status: 401 });
    const id = new URL(req.url).pathname.split("/").filter(Boolean).pop() ?? "";
    if (!id) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    const db = adminSupabase();
    const { data: conv, error: convErr } = await db.from("conversations").select("id,buyer_id").eq("id", id).single();
    if (convErr || !conv) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    const isOwner = isOwnerEmail(user.email);
    if (!isOwner && conv.buyer_id !== user.id) return NextResponse.json({ error: "Bukan percakapanmu." }, { status: 403 });
    // Hapus foto-foto di storage (best effort, jangan gagalkan penghapusan).
    try {
      const { data: msgs } = await db.from("chat_messages").select("image_url").eq("conversation_id", id);
      const paths = (msgs ?? [])
        .map((m) => m.image_url as string | null)
        .filter((u): u is string => Boolean(u))
        .map((u) => u.split("/chat-images/")[1])
        .filter(Boolean);
      if (paths.length) await db.storage.from("chat-images").remove(paths);
    } catch {}
    const { error: msgErr } = await db.from("chat_messages").delete().eq("conversation_id", id);
    if (msgErr) throw msgErr;
    const { error: convDelErr } = await db.from("conversations").delete().eq("id", id);
    if (convDelErr) throw convDelErr;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal menghapus riwayat chat." }, { status: 500 });
  }
}
