// Pesan chat.
// GET  /api/chat/messages?conversation_id=... — pesan satu percakapan.
// POST /api/chat/messages — kirim teks (body) dan/atau foto (image_url dari
//      /api/chat/upload). sender_role ditentukan server: 'owner' bila sesi
//      owner, selain itu 'buyer'. Saat OWNER membalas, insert notifikasi
//      tertarget untuk pembeli percakapan itu (recipient_user_id /
//      recipient_guest_id) — hanya dari server (service-role).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, isOwnerEmail } from "@/lib/auth-server";
import { notifyOwner } from "@/lib/owner-notify";
import { z } from "zod";

const sendSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().max(2000).optional(),
  image_url: z.string().url().max(500).optional(),
  guest_id: z.string().max(100).optional(),
});

export async function GET(req: Request) {
  try {
    const convId = new URL(req.url).searchParams.get("conversation_id");
    if (!convId) return NextResponse.json({ error: "conversation_id wajib diisi." }, { status: 400 });
    const db = adminSupabase();
    const { data: conv, error: convErr } = await db.from("conversations").select("id,buyer_id,guest_id,buyer_name,order_code").eq("id", convId).single();
    if (convErr || !conv) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    const user = await getAuthUser(req);
    // Validasi token SEKALI saja (lihat catatan di conversations/route.ts).
    const isOwner = user !== null && isOwnerEmail(user.email);
    // Chat dikunci: hanya owner atau pembeli pemilik percakapan yang login.
    const allowed =
      isOwner ||
      (user && conv.buyer_id && conv.buyer_id === user.id);
    if (!allowed) return NextResponse.json({ error: "Tidak diizinkan — chat ini hanya bisa dibuka owner atau pembeli pemilik percakapan. Coba logout lalu login lagi." }, { status: 403 });
    const { data, error } = await db.from("chat_messages").select("id,conversation_id,sender_role,sender_id,body,image_url,created_at").eq("conversation_id", convId).order("created_at", { ascending: true }).limit(200);
    if (error) throw error;
    return NextResponse.json({ conversation: conv, messages: data ?? [] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memuat pesan." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = sendSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Data pesan tidak valid." }, { status: 400 });
    const body = (parsed.data.body ?? "").trim();
    if (!body && !parsed.data.image_url) return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });
    const db = adminSupabase();
    const { data: conv, error: convErr } = await db.from("conversations").select("id,buyer_id,guest_id,buyer_name,order_code").eq("id", parsed.data.conversation_id).single();
    if (convErr || !conv) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    const user = await getAuthUser(req);
    // Validasi token SEKALI saja (lihat catatan di conversations/route.ts).
    const isOwner = user !== null && isOwnerEmail(user.email);
    // Chat dikunci: hanya owner atau pembeli pemilik percakapan yang login.
    const allowed =
      isOwner ||
      (user && conv.buyer_id && conv.buyer_id === user.id);
    if (!allowed) return NextResponse.json({ error: "Tidak diizinkan — chat ini hanya bisa dibalas owner atau pembeli pemilik percakapan. Coba logout lalu login lagi." }, { status: 403 });
    const sender_role = isOwner ? "owner" : "buyer";
    const { data: msg, error } = await db.from("chat_messages").insert({
      conversation_id: conv.id,
      sender_role,
      sender_id: user?.id ?? null,
      body: body || null,
      image_url: parsed.data.image_url ?? null,
    }).select("id,conversation_id,sender_role,body,image_url,created_at").single();
    if (error) throw error;
    await db.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conv.id);
    // Owner membalas -> notifikasi tertarget untuk pembeli percakapan itu.
    if (isOwner && (conv.buyer_id || conv.guest_id)) {
      await db.from("notifications").insert({
        recipient_user_id: conv.buyer_id ?? null,
        recipient_guest_id: conv.buyer_id ? null : conv.guest_id,
        type: "chat",
        title: "Balasan dari owner",
        body: body ? body.slice(0, 120) : "Owner mengirim foto.",
        link: `/chat/${conv.id}`,
      });
    }
    // Pembeli mengirim -> notifikasi tertarget untuk owner (lonceng dashboard).
    if (!isOwner) {
      await notifyOwner({
        type: "chat",
        title: "Chat baru dari pembeli",
        body: `${conv.buyer_name ?? "Pembeli"}: ${body ? body.slice(0, 100) : "mengirim foto"}`,
        link: "/owner",
      });
    }
    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengirim pesan." }, { status: 500 });
  }
}
