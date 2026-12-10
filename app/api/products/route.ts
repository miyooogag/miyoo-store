// API Produk publik — GET: daftar produk yang sedang dijual (untuk picker
// hadiah produk di Nobar). Hanya produk is_published.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await adminSupabase()
    .from("products")
    .select("id,name,price,image_url,slug")
    .eq("is_published", true)
    .order("name", { ascending: true })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ products: data ?? [] });
}
