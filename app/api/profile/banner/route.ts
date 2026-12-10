// Upload latar belakang (banner) profil pembeli/owner ke bucket publik `avatars`
// (folder banners/). Disimpan sebagai FILE, URL-nya di user_metadata.banner_url
// — BUKAN data URL, supaya token sesi tidak membengkak (lihat avatar route).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Login dulu untuk mengganti latar profil." }, { status: 401 });
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File gambar wajib diisi." }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "File harus berupa gambar." }, { status: 400 });
    if (file.size > 3 * 1024 * 1024) return NextResponse.json({ error: "Ukuran gambar maksimal 3 MB." }, { status: 400 });
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `banners/${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const db = adminSupabase();
    const { error } = await db.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data } = db.storage.from("avatars").getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengunggah latar profil." }, { status: 500 });
  }
}
