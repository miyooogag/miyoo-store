// Upload foto produk owner -> bucket product-images (publik).
// Hanya owner (cek server-side via Bearer/cookie).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

export async function POST(request: Request) {
  if (!(await getOwnerUser(request))) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File gambar wajib diisi." }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "File harus berupa gambar." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Ukuran gambar maksimal 5 MB." }, { status: 400 });
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const supabase = adminSupabase();
  const { error } = await supabase.storage.from("product-images").upload(fileName, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
  return NextResponse.json({ url: data.publicUrl, image_url: data.publicUrl });
}
