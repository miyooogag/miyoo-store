// Signed URL bukti pembayaran (bucket privat payment-proofs).
// Hanya owner. Dipakai dashboard owner untuk menampilkan gambar bukti.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";

export async function GET(req: Request) {
  if (!(await getOwnerUser(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const path = new URL(req.url).searchParams.get("path");
  if (!path) return NextResponse.json({ error: "path wajib diisi." }, { status: 400 });
  const { data, error } = await adminSupabase().storage.from("payment-proofs").createSignedUrl(path, 60 * 10);
  if (error || !data) return NextResponse.json({ error: "Bukti tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ url: data.signedUrl });
}
