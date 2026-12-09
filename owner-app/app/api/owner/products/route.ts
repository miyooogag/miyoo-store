// API produk owner — hanya email owner (cek server-side via Bearer/cookie).
// GET: semua produk (termasuk draft). POST: tambah (draft). PATCH: edit /
// publish-unpublish. DELETE: hapus produk.
// Saat produk DITERBITKAN (is_published false -> true), insert notifikasi
// broadcast "Produk baru" ke tabel notifications (recipient NULL = semua
// pembeli, termasuk tamu). Insert hanya dari server (service-role).
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUser } from "@/lib/auth-server";
import { z } from "zod";

async function authorizedOwner(req: Request) {
  return (await getOwnerUser(req)) !== null;
}

const CATEGORIES = ["AI Tools", "Editing", "Desain", "Produktivitas", "Edukasi", "Lainnya"];

const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  price: z.number().int().nonnegative(),
  description: z.string().optional(),
  image_url: z.string().url().optional(),
  category: z.enum(CATEGORIES as [string, ...string[]]).optional(),
});

export async function GET(req: Request) {
  if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await adminSupabase()
    .from("products")
    .select("id,name,slug,description,price,image_url,category,is_published,created_at")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ products: data });
}

export async function POST(req: Request) {
  if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data produk tidak valid." }, { status: 400 });
  const db = adminSupabase();
  const insertRow: Record<string, unknown> = { ...parsed.data, is_published: false };
  let { data, error } = await db.from("products").insert(insertRow).select("id").single();
  if (error && parsed.data.category) {
    // Kolom category mungkin belum ada (migrasi tahap 2 belum dijalankan).
    delete insertRow.category;
    ({ data, error } = await db.from("products").insert(insertRow).select("id").single());
  }
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Gagal menyimpan produk." }, { status: 400 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string") return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  const db = adminSupabase();
  const updates: Record<string, unknown> = {};
  if (typeof body.is_published === "boolean") updates.is_published = body.is_published;
  if (typeof body.name === "string" && body.name.trim().length >= 2) updates.name = body.name.trim();
  if (typeof body.slug === "string" && /^[a-z0-9-]+$/.test(body.slug)) updates.slug = body.slug;
  if (typeof body.price === "number" && Number.isInteger(body.price) && body.price >= 0) updates.price = body.price;
  if (typeof body.description === "string") updates.description = body.description;
  if (typeof body.image_url === "string") updates.image_url = body.image_url;
  if (typeof body.category === "string" && (CATEGORIES as string[]).includes(body.category)) updates.category = body.category;
  if (Object.keys(updates).length === 0) return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });

  // Apakah ini penerbitan (false -> true)? Perlu status lama dulu.
  let wasPublished = false;
  let productName = "";
  if (updates.is_published === true) {
    const { data: before } = await db.from("products").select("is_published,name").eq("id", body.id).single();
    wasPublished = !!before?.is_published;
    productName = before?.name ?? "";
  }
  let { error } = await db.from("products").update(updates).eq("id", body.id);
  if (error && updates.category) {
    delete updates.category;
    ({ error } = await db.from("products").update(updates).eq("id", body.id));
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Produk baru diterbitkan -> notifikasi broadcast untuk semua pembeli.
  if (updates.is_published === true && !wasPublished) {
    const name = (updates.name as string) || productName || "Produk baru";
    const { data: prod } = await db.from("products").select("slug").eq("id", body.id).single();
    await db.from("notifications").insert({
      recipient_user_id: null,
      recipient_guest_id: null,
      type: "product",
      title: `Produk baru: ${name}`,
      body: "Ada produk baru di MIYOO STORE. Yuk lihat!",
      link: prod?.slug ? `/products/${prod.slug}` : "/#products",
    });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await authorizedOwner(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string") return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  const { error } = await adminSupabase().from("products").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
