// API Hadiah — POST: kirim hadiah di room Nobar.
// Login wajib. Body:
//   { recipient_id, gift_type: "emoji", gift_key } — gratis, langsung terkirim.
//   { recipient_id, gift_type: "product", product_id, pay_with?: "dana" | "saldo" }
//     — pay_with "dana" (default): dibuatkan pesanan, bayar via halaman
//       pesanan, hadiah masuk ke profil penerima setelah dibayar.
//     — pay_with "saldo": bayar pakai coin (harga / 20), hadiah LANGSUNG
//       terkirim + diumumkan di room nobar.
// Hadiah emoji langsung diumumkan di chat room nobar + penerimanya dapat
// animasi hadiah terbang di kursinya. Pengirim otomatis ikut gabung room.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { findEmojiGift } from "@/lib/gifts";
import { rupiahToCoins } from "@/lib/coins";

function orderCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MYO-${ymd}-${rand}`;
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk mengirim hadiah." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const recipientId = typeof body?.recipient_id === "string" ? body.recipient_id : "";
  const giftType = body?.gift_type;
  if (!recipientId) return NextResponse.json({ error: "Penerima wajib diisi." }, { status: 400 });
  if (recipientId === user.id) return NextResponse.json({ error: "Tidak bisa mengirim hadiah ke diri sendiri." }, { status: 400 });
  if (giftType !== "emoji" && giftType !== "product") return NextResponse.json({ error: "Jenis hadiah tidak valid." }, { status: 400 });

  const supabase = adminSupabase();
  const { data: recipient } = await supabase.auth.admin.getUserById(recipientId);
  if (!recipient?.user) return NextResponse.json({ error: "Penerima tidak ditemukan." }, { status: 404 });
  const recipientName =
    ((recipient.user.user_metadata as Record<string, unknown>)?.display_name_raw as string) ||
    ((recipient.user.user_metadata as Record<string, unknown>)?.display_name as string) ||
    recipient.user.email?.split("@")[0] ||
    "Pengguna";
  const { data: senderFull } = await supabase.auth.admin.getUserById(user.id);
  const senderMeta = (senderFull?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const senderName =
    (senderMeta?.display_name_raw as string) || (senderMeta?.display_name as string) || user.email?.split("@")[0] || "Pengguna";

  // Karakter + presence pengirim (otomatis ikut gabung room seperti chat).
  let characterIdx: number | null = null;
  const { data: ch } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
  characterIdx = (ch?.character_idx as number) ?? null;
  if (characterIdx === null) {
    characterIdx = Math.floor(Math.random() * 49) + 1;
    await supabase.from("user_characters").upsert({ user_id: user.id, character_idx: characterIdx }, { onConflict: "user_id" });
  }
  const avatarUrl =
    typeof senderMeta?.avatar_url === "string" && !(senderMeta.avatar_url as string).startsWith("data:")
      ? (senderMeta.avatar_url as string)
      : null;
  await supabase.from("nobar_presence").upsert(
    { user_id: user.id, name: senderName, character_idx: characterIdx, avatar_url: avatarUrl },
    { onConflict: "user_id" }
  );

  if (giftType === "emoji") {
    const gift = findEmojiGift(typeof body?.gift_key === "string" ? body.gift_key : "");
    if (!gift) return NextResponse.json({ error: "Hadiah tidak ditemukan." }, { status: 400 });
    const { error } = await supabase.from("gifts").insert({
      sender_id: user.id,
      sender_name: senderName,
      recipient_id: recipientId,
      recipient_name: recipientName,
      gift_type: "emoji",
      gift_key: gift.key,
      gift_label: `${gift.emoji} ${gift.label}`,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    // Umumkan di chat room (muncul juga jadi bubble di atas karakter pengirim).
    await supabase.from("nobar_messages").insert({
      user_id: user.id,
      name: senderName,
      message: `mengirim ${gift.emoji} ${gift.label} ke ${recipientName} 🎁`,
    });
    return NextResponse.json({ ok: true, gift_type: "emoji", gift_label: `${gift.emoji} ${gift.label}` });
  }

  // Hadiah produk: buat pesanan untuk penerima (pengirim yang bayar).
  const productId = typeof body?.product_id === "string" ? body.product_id : "";
  if (!productId) return NextResponse.json({ error: "Produk wajib dipilih." }, { status: 400 });
  const { data: product } = await supabase
    .from("products")
    .select("id,name,price,is_published")
    .eq("id", productId)
    .maybeSingle();
  if (!product || !(product as { is_published: boolean }).is_published) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
  const p = product as { id: string; name: string; price: number };
  const code = orderCode();
  const total = Number(p.price);
  const payWithSaldo = body?.pay_with === "saldo";
  const paymentMethod = payWithSaldo ? "saldo" : "dana";
  const { error: orderErr } = await supabase.from("orders").insert({
    order_code: code,
    user_id: user.id,
    customer_name: senderName,
    customer_email: user.email ?? "",
    whatsapp: null,
    total_amount: total,
    payment_method: paymentMethod,
    payment_status: "pending",
    order_status: "pending_payment",
    gift_recipient_id: recipientId,
    gift_recipient_name: recipientName,
  });
  if (orderErr) return NextResponse.json({ error: orderErr.message }, { status: 500 });
  const { data: orderRow } = await supabase.from("orders").select("id").eq("order_code", code).maybeSingle();
  if (orderRow) {
    await supabase.from("order_items").insert({
      order_id: (orderRow as { id: string }).id,
      product_id: p.id,
      product_name: p.name,
      quantity: 1,
      unit_price: total,
      line_total: total,
    });
  }
  if (payWithSaldo) {
    // Bayar pakai coin: potong dulu (atomik). Gagal -> pesanan dihapus.
    const coins = rupiahToCoins(total);
    const { data: spent, error: spendErr } = await supabase.rpc("spend_wallet", {
      p_user_id: user.id,
      p_amount: coins,
      p_type: "gift",
      p_description: `Hadiah 🛍️ ${p.name} ke ${recipientName}`,
      p_reference: code,
    });
    if (spendErr) return NextResponse.json({ error: spendErr.message }, { status: 500 });
    if (spent !== true) {
      if (orderRow) await supabase.from("order_items").delete().eq("order_id", (orderRow as { id: string }).id);
      await supabase.from("orders").delete().eq("order_code", code);
      return NextResponse.json({ error: `Coin tidak cukup. Hadiah ini butuh ${coins.toLocaleString("id-ID")} 🪙 — isi coin dulu ya.` }, { status: 400 });
    }
    await supabase.from("orders").update({ payment_status: "paid", order_status: "processing" }).eq("order_code", code);
    await supabase.from("payments").insert({ order_id: (orderRow as { id: string }).id, provider: "saldo", status: "paid", amount: total });
  } else {
    if (orderRow) {
      await supabase.from("payments").insert({ order_id: (orderRow as { id: string }).id, provider: "dana", status: "pending", amount: total });
    }
  }
  const { error: giftErr } = await supabase.from("gifts").insert({
    sender_id: user.id,
    sender_name: senderName,
    recipient_id: recipientId,
    recipient_name: recipientName,
    gift_type: "product",
    gift_key: p.id,
    gift_label: `🛍️ ${p.name}`,
    product_id: p.id,
    order_code: code,
  });
  if (giftErr) return NextResponse.json({ error: giftErr.message }, { status: 500 });
  // Hadiah coin langsung lunas -> umumkan di room nobar sekarang juga.
  if (payWithSaldo) {
    await supabase.from("nobar_messages").insert({
      user_id: user.id,
      name: senderName,
      message: `mengirim 🛍️ ${p.name} ke ${recipientName} 🎁`,
    });
    return NextResponse.json({ ok: true, gift_type: "product", gift_label: `🛍️ ${p.name}`, order_code: code, total, paid: true });
  }
  return NextResponse.json({ ok: true, gift_type: "product", gift_label: `🛍️ ${p.name}`, order_code: code, total });
}
