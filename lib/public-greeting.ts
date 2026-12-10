// Sambutan otomatis di Chat Publik — diposting ATAS NAMA AKUN OWNER
// (is_owner: true, nama + foto owner). Dipakai saat ada yang gabung
// (sekali per akun), ada yang order, dan ada top-up yang disetujui.
// Semua best-effort: gagal posting tidak boleh menggagalkan aksi utamanya.
import { adminSupabase } from "@/lib/supabase";
import { getOwnerUserId } from "@/lib/owner-notify";

async function ownerIdentity(): Promise<{ id: string; name: string; avatarUrl: string | null } | null> {
  try {
    const ownerId = await getOwnerUserId();
    if (!ownerId) return null;
    const db = adminSupabase();
    let name = "𝑚𝑎𝑥";
    let avatarUrl: string | null = null;
    try {
      const { data } = await db.auth.admin.getUserById(ownerId);
      const dn = (data.user?.user_metadata?.display_name as string) || "";
      if (dn.trim()) name = dn.trim();
      const av = (data.user?.user_metadata?.avatar_url as string) || "";
      if (av && !av.startsWith("data:")) avatarUrl = av;
    } catch {}
    return { id: ownerId, name, avatarUrl };
  } catch {
    return null;
  }
}

export async function postOwnerGreeting(message: string): Promise<void> {
  try {
    const owner = await ownerIdentity();
    if (!owner) return;
    await adminSupabase().from("public_chat_messages").insert({
      user_id: owner.id,
      name: owner.name,
      message,
      is_owner: true,
      avatar_url: owner.avatarUrl,
    });
  } catch {}
}

// Sambutan gabung — sekali saja per akun (dicatat di public_greetings).
// Akun owner sendiri tidak disambut.
export async function postJoinGreetingOnce(userId: string): Promise<void> {
  try {
    const db = adminSupabase();
    const owner = await ownerIdentity();
    if (owner && userId === owner.id) return;
    const { error: insErr } = await db.from("public_greetings").insert({ user_id: userId, kind: "join" });
    if (insErr) return; // sudah pernah disambut (duplikat) — diam.
    let name = "teman baru";
    try {
      const { data } = await db.auth.admin.getUserById(userId);
      const meta = data.user?.user_metadata ?? {};
      const dn = ((meta.display_name_raw as string) || (meta.display_name as string) || "").trim();
      if (dn) name = dn;
      else if (data.user?.email) name = data.user.email.split("@")[0];
    } catch {}
    await postOwnerGreeting(`🎉 Selamat datang di MIYOO STORE, ${name}! Senang kamu gabung~ ♡`);
  } catch {}
}
