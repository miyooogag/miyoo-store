// API Testimoni — GET: daftar testimoni yang disetujui (publik) + info login/owner.
// POST: tulis testimoni (WAJIB login akun pembeli, 1 akun = 1 testimoni).
// Badge "Pembeli Terverifikasi" kalau user punya pesanan yang tidak dibatalkan.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser, getOwnerUser } from "@/lib/auth-server";

export async function GET(req: Request) {
  const supabase = adminSupabase();
  const { data: approved, error } = await supabase
    .from("testimonials")
    .select("id,name,rating,message,is_verified,created_at")
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const user = await getAuthUser(req);
  const isOwner = (await getOwnerUser(req)) !== null;
  let pending: Record<string, unknown>[] = [];
  let mine = false;
  if (isOwner) {
    const { data } = await supabase
      .from("testimonials")
      .select("id,name,rating,message,is_verified,created_at")
      .eq("is_approved", false)
      .order("created_at", { ascending: false });
    pending = (data ?? []) as Record<string, unknown>[];
  }
  if (user) {
    const { data } = await supabase.from("testimonials").select("id").eq("user_id", user.id).maybeSingle();
    mine = !!data;
  }

  return NextResponse.json({
    testimonials: approved ?? [],
    pending,
    isOwner,
    loggedIn: !!user,
    mine,
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk menulis testimoni." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const rating = Number(body?.rating);
  if (name.length < 2) return NextResponse.json({ error: "Isi namamu dulu ya." }, { status: 400 });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Pilih bintang 1 sampai 5." }, { status: 400 });
  if (message.length < 2 || message.length > 500) return NextResponse.json({ error: "Tulis testimoni 2 sampai 500 karakter." }, { status: 400 });

  const supabase = adminSupabase();
  const { data: existing } = await supabase.from("testimonials").select("id").eq("user_id", user.id).maybeSingle();
  if (existing) return NextResponse.json({ error: "Kamu sudah menulis testimoni. Terima kasih!" }, { status: 409 });

  // Terverifikasi kalau pernah punya pesanan yang tidak dibatalkan.
  const { data: order } = await supabase
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
    .neq("order_status", "cancelled")
    .limit(1)
    .maybeSingle();

  const { error: insertError } = await supabase.from("testimonials").insert({
    user_id: user.id,
    name,
    rating,
    message,
    is_verified: !!order,
    is_approved: false,
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
  return NextResponse.json({ ok: true, message: "Testimoni terkirim, menunggu persetujuan owner. Terima kasih!" });
}
