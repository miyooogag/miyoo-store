// API Sambutan gabung — POST /api/public-chat/greet { kind: "join" }:
// memposting sambutan otomatis dari akun owner di Chat Publik saat
// seseorang pertama kali gabung. Sekali per akun (anti-duplikat di
// public_greetings). Dipanggil best-effort dari halaman login & callback.
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-server";
import { postJoinGreetingOnce } from "@/lib/public-greeting";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (body?.kind !== "join") return NextResponse.json({ error: "kind tidak dikenal." }, { status: 400 });
  await postJoinGreetingOnce(user.id);
  return NextResponse.json({ ok: true });
}
