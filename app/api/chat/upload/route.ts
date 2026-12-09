// Upload foto chat ke bucket publik chat-images (anon-upload/public-read).
// Dipakai pembeli yang sudah login dan owner. Validasi: gambar, maks 5 MB.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  try {
    // Chat dikunci: hanya pengguna yang sudah login boleh mengunggah foto chat.
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Login dulu untuk mengirim foto." }, { status: 401 });
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File gambar wajib diisi." }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "File harus berupa gambar." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Ukuran gambar maksimal 5 MB." }, { status: 400 });
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const db = adminSupabase();
    const { error } = await db.storage.from("chat-images").upload(path, file, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data } = db.storage.from("chat-images").getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengunggah foto." }, { status: 500 });
  }
}
