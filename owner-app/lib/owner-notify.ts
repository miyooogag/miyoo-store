// Notifikasi untuk OWNER (penjual): chat baru dari pembeli, pesanan baru,
// bukti pembayaran masuk. Disimpan sebagai baris tertarget ke user id owner
// di tabel notifications, supaya lonceng di dashboard owner menampilkannya.
// Dipanggil best-effort dari API route server (gagal diam-diam).
import { adminSupabase } from "@/lib/supabase";
import { OWNER_EMAIL } from "@/lib/auth-server";

let ownerIdCache: string | null = null;

export async function getOwnerUserId(): Promise<string | null> {
  if (ownerIdCache) return ownerIdCache;
  try {
    const { data } = await adminSupabase().auth.admin.listUsers({ perPage: 100 });
    const u = data.users.find((x) => x.email?.toLowerCase() === OWNER_EMAIL.toLowerCase());
    if (u) ownerIdCache = u.id;
    return u?.id ?? null;
  } catch {
    return null;
  }
}

export async function notifyOwner(input: { type: "chat" | "order" | "proof"; title: string; body: string; link: string }) {
  try {
    const ownerId = await getOwnerUserId();
    if (!ownerId) return;
    await adminSupabase().from("notifications").insert({
      recipient_user_id: ownerId,
      recipient_guest_id: null,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link,
      is_read: false,
    });
  } catch {}
}
