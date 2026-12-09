// fetch() dengan token sesi localStorage di header Authorization: Bearer.
// Dipakai semua panggilan client -> API route yang butuh identitas
// (owner, chat, notifikasi, pesanan). Kalau belum login, header dilewati
// dan server memakai fallback cookie/guest_id.
import { getAccessToken } from "@/lib/supabase-browser";

export async function authedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
