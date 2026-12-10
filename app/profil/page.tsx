// Halaman profil pengguna gaya Discord: banner latar sendiri, foto sendiri,
// nama tampilan dengan tulisan unik (gaya huruf + hiasan), bio, tanggal join,
// badge, seksi border eksklusif, dan seksi hadiah (riwayat gift Nobar).
// Foto disimpan sebagai FILE di bucket `avatars` (bukan data URL) supaya token
// sesi tidak membengkak (lihat /api/profile/avatar).
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import BorderAvatar from "@/components/BorderAvatar";
import { BORDERS } from "@/lib/borders";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { authedFetch } from "@/lib/auth-fetch";

// ---------- Nama unik: gaya huruf + hiasan ----------
// Hanya huruf/angka ASCII yang diubah; spasi & simbol lain dibiarkan apa adanya.
function styleChar(ch: string, style: string): string {
  const c = ch.codePointAt(0);
  if (c === undefined) return ch;
  const shift = (base: number, from: number) => String.fromCodePoint(base + (c - from));
  if (c >= 65 && c <= 90) {
    if (style === "bold") return shift(0x1d400, 65);
    if (style === "italic") return shift(0x1d434, 65);
    if (style === "mono") return shift(0x1d670, 65);
    if (style === "circle") return shift(0x24b6, 65);
  }
  if (c >= 97 && c <= 122) {
    if (style === "bold") return shift(0x1d41a, 97);
    if (style === "italic") return shift(0x1d44e, 97);
    if (style === "mono") return shift(0x1d68a, 97);
    if (style === "circle") return shift(0x24d0, 97);
  }
  if (c >= 48 && c <= 57) {
    if (style === "bold") return shift(0x1d7ce, 48);
    if (style === "mono") return shift(0x1d7f6, 48);
    if (style === "circle") return c === 48 ? String.fromCodePoint(0x24ea) : shift(0x2460, 49);
  }
  return ch;
}
function styleName(raw: string, style: string): string {
  if (style === "normal") return raw;
  return [...raw].map((ch) => styleChar(ch, style)).join("");
}
function decorateName(styled: string, decor: string): string {
  if (decor === "heart") return `♡ ${styled} ♡`;
  if (decor === "star") return `★ ${styled} ★`;
  if (decor === "spark") return `✦ ${styled} ✦`;
  if (decor === "heartstar") return `♡★ ${styled} ★♡`;
  if (decor === "dots") return `˚₊· ${styled} ·₊˚`;
  return styled;
}
const NAME_STYLE_OPTIONS = [
  { key: "normal", label: "Normal" },
  { key: "bold", label: "𝐓𝐞𝐛𝐚𝐥" },
  { key: "italic", label: "𝑀𝑖𝑟𝑖𝑛𝑔" },
  { key: "mono", label: "𝙼𝚘𝚗𝚘" },
  { key: "circle", label: "Ⓛⓘⓝⓖⓚⓐⓡⓐⓝ" },
];
const NAME_DECOR_OPTIONS = [
  { key: "none", label: "Tanpa hiasan" },
  { key: "heart", label: "♡" },
  { key: "star", label: "★" },
  { key: "spark", label: "✦" },
  { key: "heartstar", label: "♡★" },
  { key: "dots", label: "˚₊·" },
];

type GiftItem = {
  id: string;
  gift_type: string;
  gift_key: string;
  gift_label: string;
  sender_name: string;
  recipient_name: string;
  order_code: string | null;
  status: string;
  created_at: string;
};

type FriendUser = { id: string; name: string; avatar_url: string | null; is_owner: boolean; joined_at: string };
type FriendsData = {
  friends: (FriendUser & { since: string })[];
  incoming: { id: string; user: FriendUser; created_at: string }[];
  outgoing: { id: string; user: FriendUser; created_at: string }[];
  recommendations: FriendUser[];
};

function formatGiftDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function fileToImageBlob(file: File, maxSide: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas tidak didukung di peramban ini.")); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gambar tidak bisa diproses."));
        }, "image/jpeg", 0.85);
      };
      img.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("File tidak bisa dibaca."));
    reader.readAsDataURL(file);
  });
}

const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
function formatJoinDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

type BorderState = { hasBorder: boolean; purchases: number; required: number; canClaim: boolean; isOwner: boolean; equipped_border_key?: string | null };
type ShopState = { owned: string[]; equipped: string | null; balance: number; isOwner: boolean };

export default function ProfilPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [nameStyle, setNameStyle] = useState("normal");
  const [nameDecor, setNameDecor] = useState("none");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [joined, setJoined] = useState("");
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [bannerBlob, setBannerBlob] = useState<Blob | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [border, setBorder] = useState<BorderState | null>(null);
  const [borderMsg, setBorderMsg] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [shop, setShop] = useState<ShopState | null>(null);
  const [shopMsg, setShopMsg] = useState("");
  const [shopBusy, setShopBusy] = useState<string | null>(null);
  const [giftTab, setGiftTab] = useState<"diterima" | "diberikan">("diterima");
  const [gifts, setGifts] = useState<{ received: GiftItem[]; sent: GiftItem[] } | null>(null);
  const [coins, setCoins] = useState<number | null>(null);
  const [friendsData, setFriendsData] = useState<FriendsData | null>(null);
  const [friendsMsg, setFriendsMsg] = useState("");
  const [friendActing, setFriendActing] = useState<Record<string, boolean>>({});

  const shownAvatar = avatarPreview ?? avatar;
  const shownBanner = bannerPreview ?? banner;
  const styledName = decorateName(styleName(name.trim(), nameStyle), nameDecor);

  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) { router.replace("/login?next=/profil"); return; }
      setEmail(user.email ?? "");
      setUsername(user.email?.split("@")[0] || "");
      const meta = user.user_metadata ?? {};
      setName(((meta.display_name_raw as string) || (meta.display_name as string) || user.email?.split("@")[0] || ""));
      setNameStyle((meta.name_style as string) || "normal");
      setNameDecor((meta.name_decor as string) || "none");
      setBio((meta.bio as string) || "");
      const stored = (meta.avatar_url as string) || null;
      setAvatar(stored && stored.startsWith("data:") ? null : stored);
      const storedBanner = (meta.banner_url as string) || null;
      setBanner(storedBanner && storedBanner.startsWith("data:") ? null : storedBanner);
      setJoined(user.created_at ? formatJoinDate(user.created_at) : "");
      setReady(true);
      authedFetch("/api/border").then((r) => r.json().catch(() => null)).then((b) => {
        if (b && typeof b.hasBorder === "boolean") setBorder(b);
      }).catch(() => {});
      authedFetch("/api/borders").then((r) => r.json().catch(() => null)).then((s) => {
        if (s && Array.isArray(s.owned)) setShop(s as ShopState);
      }).catch(() => {});
      authedFetch("/api/gifts").then((r) => r.json().catch(() => null)).then((g) => {
        if (g && Array.isArray(g.received) && Array.isArray(g.sent)) setGifts(g);
      }).catch(() => {});
      authedFetch("/api/wallet").then((r) => r.json().catch(() => null)).then((w) => {
        if (w && typeof w.balance === "number") setCoins(w.balance);
      }).catch(() => {});
      authedFetch("/api/friends").then((r) => r.json().catch(() => null)).then((f) => {
        if (f && Array.isArray(f.friends)) setFriendsData(f as FriendsData);
      }).catch(() => {});
    });
  }, [router]);

  async function loadFriends() {
    try {
      const r = await authedFetch("/api/friends");
      const f = await r.json().catch(() => null);
      if (r.ok && f && Array.isArray(f.friends)) setFriendsData(f as FriendsData);
    } catch {}
  }

  async function friendAction(url: string, body: Record<string, unknown>, key: string, doneMsg: string) {
    setFriendActing((p) => ({ ...p, [key]: true }));
    setFriendsMsg("");
    try {
      const res = await authedFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const b = await res.json().catch(() => null);
      if (!res.ok) throw new Error(b?.error || "Gagal memproses.");
      setFriendsMsg(b?.accepted ? "Kalian sekarang berteman! ♡" : doneMsg);
      await loadFriends();
    } catch (err) {
      setFriendsMsg(err instanceof Error ? err.message : "Gagal memproses.");
    } finally {
      setFriendActing((p) => ({ ...p, [key]: false }));
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setSaving(true);
    try {
      if (!name.trim()) throw new Error("Isi nama tampilanmu dulu ya.");
      let avatarUrl = avatar;
      if (avatarBlob) {
        const form = new FormData();
        form.append("file", avatarBlob, "avatar.jpg");
        const res = await authedFetch("/api/profile/avatar", { method: "POST", body: form });
        const up = await res.json().catch(() => null);
        if (!res.ok) throw new Error(up?.error || "Gagal mengunggah foto profil.");
        avatarUrl = up.url as string;
      }
      let bannerUrl = banner;
      if (bannerBlob) {
        const form = new FormData();
        form.append("file", bannerBlob, "banner.jpg");
        const res = await authedFetch("/api/profile/banner", { method: "POST", body: form });
        const up = await res.json().catch(() => null);
        if (!res.ok) throw new Error(up?.error || "Gagal mengunggah latar profil.");
        bannerUrl = up.url as string;
      }
      const { error: err } = await supabaseBrowser.auth.updateUser({
        data: {
          display_name: styledName,
          display_name_raw: name.trim(),
          name_style: nameStyle,
          name_decor: nameDecor,
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
          bio: bio.trim(),
        },
      });
      if (err) throw err;
      setAvatar(avatarUrl);
      setBanner(bannerUrl);
      setAvatarBlob(null);
      setBannerBlob(null);
      if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); }
      if (bannerPreview) { URL.revokeObjectURL(bannerPreview); setBannerPreview(null); }
      setInfo("Profil tersimpan ♡");
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally { setSaving(false); }
  }

  async function loadShop() {
    try {
      const r = await authedFetch("/api/borders");
      const s = await r.json().catch(() => null);
      if (r.ok && s && Array.isArray(s.owned)) setShop(s as ShopState);
    } catch {}
  }

  async function loadBorderState() {
    try {
      const r = await authedFetch("/api/border");
      const b = await r.json().catch(() => null);
      if (r.ok && b && typeof b.hasBorder === "boolean") setBorder(b);
    } catch {}
  }

  async function shopAction(action: "buy" | "equip", borderKey: string, label: string) {
    setShopMsg("");
    setShopBusy(`${action}:${borderKey}`);
    try {
      const res = await authedFetch("/api/borders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, border_key: borderKey }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memproses.");
      if (typeof body?.balance === "number") setCoins(body.balance);
      if (action === "buy") setShopMsg(body?.already ? "Kamu sudah punya border ini!" : `Border ${label} berhasil dibeli! Tekan "Pakai" untuk memasangnya.`);
      else setShopMsg(`Border ${label} sekarang dipakai!`);
      await loadShop();
      if (action === "equip") await loadBorderState();
    } catch (err) {
      setShopMsg(err instanceof Error ? err.message : "Gagal memproses.");
    } finally {
      setShopBusy(null);
    }
  }

  async function claimBorder() {
    setBorderMsg("");
    setClaiming(true);
    try {
      const res = await authedFetch("/api/border", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal klaim border.");
      setBorderMsg(body?.message ?? "Border berhasil diklaim!");
      const r = await authedFetch("/api/border");
      const b = await r.json().catch(() => null);
      if (b && typeof b.hasBorder === "boolean") setBorder(b);
      await loadShop();
    } catch (err) {
      setBorderMsg(err instanceof Error ? err.message : "Gagal klaim border.");
    } finally {
      setClaiming(false);
    }
  }

  async function logout() {
    await supabaseBrowser.auth.signOut();
    try {
      await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clear: true }) });
    } catch {}
    router.push("/");
    router.refresh();
  }

  if (!ready) return (<><Header /><main style={{ maxWidth: 480, margin: "0 auto", padding: "2rem 1rem" }}><p>Memuat profil…</p></main></>);

  return (
    <>
      <Header />
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "1.5rem 1rem 2rem" }}>
        {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
        {info ? <p role="status" style={{ background: "#e2f7e7", color: "#2a6b3a", padding: "0.6rem", borderRadius: 10 }}>{info}</p> : null}

        {/* Kartu profil gaya Discord */}
        <div className="card" style={{ overflow: "hidden", padding: 0 }}>
          <div
            style={{
              height: 150,
              background: shownBanner
                ? `url(${shownBanner}) center/cover no-repeat`
                : "linear-gradient(135deg, #6b21a8, #a855f7 55%, #DE4A5B)",
            }}
          />
          <div style={{ padding: "0 16px 16px", marginTop: -42 }}>
            <div style={{ position: "relative", width: 84, height: 84 }}>
              <BorderAvatar
                src={shownAvatar}
                name={styledName || "Pembeli"}
                size={84}
                borderKey={border?.equipped_border_key ?? (border?.hasBorder ? "eksklusif" : null)}
                embers={(border?.equipped_border_key ?? (border?.hasBorder ? "eksklusif" : null)) === "eksklusif"}
              />
              <span
                aria-hidden
                title="Online"
                style={{ position: "absolute", right: 0, bottom: 2, width: 20, height: 20, borderRadius: 9999, background: "#22c55e", border: "3px solid #fff" }}
              />
            </div>
            <h1 style={{ margin: "10px 0 2px", fontSize: 26, wordBreak: "break-word" }}>{styledName || name || "Pembeli"}</h1>
            <div style={{ color: "#987f87", fontSize: 14 }}>{username}</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
              {border?.isOwner ? <span className="pill">★ OWNER</span> : null}
              {border?.hasBorder ? <span className="pill">🔥 Border Eksklusif</span> : null}
              {border && border.purchases > 0 ? <span className="pill">✓ Pembeli Terverifikasi</span> : null}
            </div>
            {bio ? (
              <p style={{ margin: "12px 0 0", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{bio}</p>
            ) : (
              <p style={{ margin: "12px 0 0", color: "#987f87" }}>Belum ada bio — tekan Edit Profile untuk isi bio kamu.</p>
            )}
            <p style={{ margin: "12px 0 0", fontSize: 14, color: "#987f87" }}>
              Member Since<br />
              <strong style={{ color: "#3B2320" }}>{joined || "—"}</strong>
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
              <button className="btn" type="button" onClick={() => setEditing((v) => !v)}>✏️ Edit Profile</button>
              <Link href="/pesanan" className="btn">Pesanan Saya</Link>
              <Link href="/" className="btn">Beranda</Link>
              <button type="button" className="btn" onClick={logout}>Keluar</button>
            </div>
          </div>

          {editing ? (
            <form onSubmit={save} style={{ display: "grid", gap: 12, padding: "14px 16px 16px", borderTop: "1px solid #f3e2e2" }}>
              <label>Nama tampilan
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={30} />
              </label>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Gaya tulisan nama</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {NAME_STYLE_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      className="btn"
                      style={nameStyle === o.key ? { background: "#DE4A5B", color: "#fff" } : undefined}
                      onClick={() => setNameStyle(o.key)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, margin: "10px 0 4px" }}>Hiasan nama</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {NAME_DECOR_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      className="btn"
                      style={nameDecor === o.key ? { background: "#DE4A5B", color: "#fff" } : undefined}
                      onClick={() => setNameDecor(o.key)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                <p style={{ margin: "8px 0 0", fontSize: 14 }}>
                  Preview: <strong style={{ fontSize: 18 }}>{styledName || "…"}</strong>
                </p>
              </div>
              <label>Bio (maks 150 karakter)
                <textarea className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={150} rows={3} placeholder="Ceritakan sedikit tentang kamu…" />
              </label>
              <label>Foto profil
                <input
                  className="input"
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const blob = await fileToImageBlob(file, 256);
                      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
                      setAvatarPreview(URL.createObjectURL(blob));
                      setAvatarBlob(blob);
                    } catch (err) { setError(err instanceof Error ? err.message : "Gagal membaca gambar."); }
                  }}
                />
              </label>
              {shownAvatar ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => { setAvatar(null); setAvatarBlob(null); if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); } }}
                >
                  Hapus Foto
                </button>
              ) : null}
              <label>Latar belakang profil
                <input
                  className="input"
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const blob = await fileToImageBlob(file, 1024);
                      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
                      setBannerPreview(URL.createObjectURL(blob));
                      setBannerBlob(blob);
                    } catch (err) { setError(err instanceof Error ? err.message : "Gagal membaca gambar."); }
                  }}
                />
              </label>
              {shownBanner ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => { setBanner(null); setBannerBlob(null); if (bannerPreview) { URL.revokeObjectURL(bannerPreview); setBannerPreview(null); } }}
                >
                  Hapus Latar
                </button>
              ) : null}
              <label>Email (akun)
                <input className="input" value={email} readOnly disabled />
              </label>
              <button className="btn" type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan Profil"}</button>
            </form>
          ) : null}
        </div>

        {/* Saldo Coin */}
        <div className="card" style={{ marginTop: 16, background: "linear-gradient(135deg, #fff6d8, #ffe9f3)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>🪙 Saldo Coin</h2>
              <p style={{ margin: "4px 0 0", fontSize: 14 }}>
                {coins === null ? "Memuat…" : <b style={{ fontSize: 20 }}>{coins.toLocaleString("id-ID")} 🪙</b>}
                <span style={{ color: "#987f87" }}> · 1 coin = Rp20 · buat hadiah di Nobar & belanja</span>
              </p>
            </div>
            <Link href="/saldo" className="btn">Isi Coin</Link>
          </div>
        </div>

        {/* Border eksklusif — untuk sekarang baru ada satu border, jadi
            tidak ada pilihan border; yang diklaim langsung terpasang. */}
        <div className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>Border Avatar Eksklusif</h2>
          {border ? (
            border.hasBorder ? (
              <div>
                <p style={{ margin: "0 0 10px" }}>Kamu sudah punya border eksklusif! Avatar kamu sekarang berapi-api, dan kamu bisa chat di <Link href="/chat-publik" style={{ color: "#DE4A5B", fontWeight: 700 }}>Chat Publik Eksklusif</Link>.</p>
                <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
                  <BorderAvatar src={shownAvatar} name={styledName || "Pembeli"} size={140} hasBorder embers />
                </div>
              </div>
            ) : (
              <div>
                <p style={{ margin: "0 0 10px" }}>
                  Belanja {border.required}x untuk klaim border avatar eksklusif yang beranimasi api. Kamu sudah {border.purchases}/{border.required} pembelian.
                </p>
                <div style={{ background: "#FDF3E1", borderRadius: 999, height: 12, overflow: "hidden", marginBottom: 12 }}>
                  <div style={{ width: `${Math.min(100, (border.purchases / border.required) * 100)}%`, height: "100%", background: "#DE4A5B" }} />
                </div>
                {border.canClaim ? (
                  <button className="btn" type="button" onClick={claimBorder} disabled={claiming}>
                    {claiming ? "Mengklaim…" : "Klaim Border Eksklusif"}
                  </button>
                ) : (
                  <p style={{ margin: 0, fontSize: 14, color: "#987f87" }}>Belanja {border.required - border.purchases}x lagi untuk membuka klaim.</p>
                )}
              </div>
            )
          ) : (
            <p>Memuat status border…</p>
          )}
          {borderMsg ? <p style={{ margin: "10px 0 0", fontSize: 14 }}>{borderMsg}</p> : null}
        </div>

        {/* Toko Border — 9 border baru, beli pakai coin, masing-masing terkunci */}
        <div className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>🛍️ Toko Border</h2>
          <p style={{ margin: "0 0 4px", fontSize: 14 }}>
            Saldo kamu: <b>{(shop?.balance ?? coins ?? 0).toLocaleString("id-ID")} 🪙</b>
            {" · "}<Link href="/saldo" style={{ color: "#DE4A5B", fontWeight: 700 }}>Isi Coin</Link>
          </p>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "#987f87" }}>
            Beli border pakai coin — Imut 50 🪙 (Rp1.000) · Keren 75 🪙 (Rp1.500) · Horor 100 🪙 (Rp2.000). Satu border dipakai dalam satu waktu.
          </p>
          {shop === null ? (
            <p style={{ margin: 0 }}>Memuat toko border…</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
              {BORDERS.map((b) => {
                const owned = shop.owned.includes(b.key);
                const equipped = shop.equipped === b.key;
                const busy = shopBusy === `buy:${b.key}` || shopBusy === `equip:${b.key}`;
                const cantAfford = !shop.isOwner && !owned && shop.balance < b.price;
                return (
                  <div key={b.key} style={{ border: equipped ? "2px solid #DE4A5B" : "1px solid #f3e2e2", borderRadius: 14, padding: 12, textAlign: "center", background: equipped ? "#fff5f5" : "#fff" }}>
                    <div style={{ display: "flex", justifyContent: "center", padding: "6px 0 2px" }}>
                      <BorderAvatar src={shownAvatar} name={styledName || "Pembeli"} size={104} borderKey={b.key} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{b.name}</div>
                    <span className="pill" style={{ fontSize: 11 }}>{b.category} · {b.price} 🪙</span>
                    <p style={{ margin: "8px 0 10px", fontSize: 12, lineHeight: 1.5, color: "#987f87" }}>{b.desc}</p>
                    {equipped ? (
                      <button className="btn" type="button" disabled style={{ width: "100%" }}>Dipakai ✓</button>
                    ) : owned ? (
                      <button className="btn" type="button" disabled={busy} style={{ width: "100%" }} onClick={() => void shopAction("equip", b.key, b.name)}>
                        {busy ? "Memasang…" : "Pakai"}
                      </button>
                    ) : (
                      <button className="btn" type="button" disabled={busy || cantAfford} style={{ width: "100%" }} onClick={() => void shopAction("buy", b.key, b.name)}>
                        {busy ? "Membeli…" : shop.isOwner ? "Ambil gratis" : `Beli 🪙 ${b.price}`}
                      </button>
                    )}
                    {cantAfford ? <div style={{ fontSize: 11, color: "#b26a00", marginTop: 4 }}>Coin kurang — isi coin dulu ya.</div> : null}
                  </div>
                );
              })}
            </div>
          )}
          {shopMsg ? <p style={{ margin: "10px 0 0", fontSize: 14 }}>{shopMsg}</p> : null}
        </div>

        {/* Hadiah — riwayat gift Nobar (emoji gratis + produk toko) */}
        <div className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>🎁 Hadiah</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button type="button" className="btn" style={giftTab === "diterima" ? { background: "#DE4A5B", color: "#fff" } : undefined} onClick={() => setGiftTab("diterima")}>Diterima</button>
            <button type="button" className="btn" style={giftTab === "diberikan" ? { background: "#DE4A5B", color: "#fff" } : undefined} onClick={() => setGiftTab("diberikan")}>Diberikan</button>
          </div>
          {gifts === null ? (
            <p style={{ margin: 0 }}>Memuat riwayat hadiah…</p>
          ) : giftTab === "diterima" ? (
            gifts.received.length === 0 ? (
              <p style={{ margin: 0 }}>Belum ada hadiah yang kamu terima. Hadiah yang dikirim ke kamu di Nobar muncul di sini.</p>
            ) : (
              <div>
                {gifts.received.map((g) => (
                  <div key={g.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0", borderTop: "1px dashed #e8d5c0" }}>
                    <span style={{ fontSize: 20 }}>{g.gift_label.split(" ")[0]}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{g.gift_label}</div>
                      <div style={{ fontSize: 12, color: "#987f87" }}>dari {g.sender_name} · {formatGiftDate(g.created_at)}</div>
                    </div>
                    {g.order_code ? <span style={{ fontSize: 11, color: "#987f87" }}>{g.order_code}</span> : null}
                  </div>
                ))}
              </div>
            )
          ) : gifts.sent.length === 0 ? (
            <p style={{ margin: 0 }}>Kamu belum memberikan hadiah ke siapa pun. Kirim hadiah di Nobar, riwayatnya muncul di sini.</p>
          ) : (
            <div>
              {gifts.sent.map((g) => (
                <div key={g.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0", borderTop: "1px dashed #e8d5c0" }}>
                  <span style={{ fontSize: 20 }}>{g.gift_label.split(" ")[0]}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{g.gift_label}</div>
                    <div style={{ fontSize: 12, color: "#987f87" }}>ke {g.recipient_name} · {formatGiftDate(g.created_at)}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: g.status === "Terkirim" ? "#2e7d32" : "#b26a00" }}>{g.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* Teman — tambah teman & rekomendasi dari akun yang pernah login */}
        <div className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>👥 Teman</h2>
          {friendsMsg ? <p style={{ margin: "0 0 10px", fontSize: 14 }}>{friendsMsg}</p> : null}
          {friendsData === null ? (
            <p style={{ margin: 0 }}>Memuat teman…</p>
          ) : (
            <div>
              {friendsData.incoming.length > 0 ? (
                <div style={{ marginBottom: 12 }}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Permintaan masuk</h3>
                  {friendsData.incoming.map((r) => (
                    <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px dashed #e8d5c0" }}>
                      {r.user.avatar_url ? (
                        <img src={r.user.avatar_url} alt={r.user.name} style={{ width: 40, height: 40, borderRadius: 9999, objectFit: "cover" }} />
                      ) : (
                        <span style={{ width: 40, height: 40, borderRadius: 9999, background: "#FDF3E1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🙂</span>
                      )}
                      <div style={{ flex: 1 }}>
                        <b>{r.user.name}</b>
                        {r.user.is_owner ? <span className="pill" style={{ marginLeft: 6 }}>★ OWNER</span> : null}
                        <div style={{ fontSize: 12, color: "#987f87" }}>mau berteman denganmu</div>
                      </div>
                      <button type="button" className="btn" disabled={friendActing[r.id]} onClick={() => void friendAction("/api/friends/respond", { request_id: r.id, accept: true }, r.id, "Permintaan diterima!")} style={{ padding: "6px 12px" }}>Terima</button>
                      <button type="button" className="btn secondary" disabled={friendActing[r.id]} onClick={() => void friendAction("/api/friends/respond", { request_id: r.id, accept: false }, r.id, "Permintaan ditolak.")} style={{ padding: "6px 12px" }}>Tolak</button>
                    </div>
                  ))}
                </div>
              ) : null}
              <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Temanmu ({friendsData.friends.length})</h3>
              {friendsData.friends.length === 0 ? (
                <p style={{ margin: "0 0 12px", fontSize: 14, color: "#987f87" }}>Belum ada teman. Tambah dari rekomendasi di bawah ya!</p>
              ) : (
                <div style={{ marginBottom: 12 }}>
                  {friendsData.friends.map((f) => (
                    <div key={f.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px dashed #e8d5c0" }}>
                      {f.avatar_url ? (
                        <img src={f.avatar_url} alt={f.name} style={{ width: 40, height: 40, borderRadius: 9999, objectFit: "cover" }} />
                      ) : (
                        <span style={{ width: 40, height: 40, borderRadius: 9999, background: "#FDF3E1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🙂</span>
                      )}
                      <div style={{ flex: 1 }}>
                        <b>{f.name}</b>
                        {f.is_owner ? <span className="pill" style={{ marginLeft: 6 }}>★ OWNER</span> : null}
                      </div>
                      <button type="button" className="btn secondary" disabled={friendActing[`rm-${f.id}`]} onClick={() => { if (window.confirm(`Berhenti berteman dengan ${f.name}?`)) void friendAction("/api/friends/remove", { friend_id: f.id }, `rm-${f.id}`, "Pertemanan dihapus."); }} style={{ padding: "6px 12px", fontSize: 12 }}>Hapus</button>
                    </div>
                  ))}
                </div>
              )}
              <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Rekomendasi teman</h3>
              {friendsData.recommendations.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, color: "#987f87" }}>Belum ada rekomendasi — akun yang pernah login akan muncul di sini.</p>
              ) : (
                <div>
                  {friendsData.recommendations.map((u) => {
                    const sent = friendsData.outgoing.some((o) => o.user.id === u.id);
                    return (
                      <div key={u.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px dashed #e8d5c0" }}>
                        {u.avatar_url ? (
                          <img src={u.avatar_url} alt={u.name} style={{ width: 40, height: 40, borderRadius: 9999, objectFit: "cover" }} />
                        ) : (
                          <span style={{ width: 40, height: 40, borderRadius: 9999, background: "#FDF3E1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🙂</span>
                        )}
                        <div style={{ flex: 1 }}>
                          <b>{u.name}</b>
                          {u.is_owner ? <span className="pill" style={{ marginLeft: 6 }}>★ OWNER</span> : null}
                          <div style={{ fontSize: 12, color: "#987f87" }}>Gabung {formatJoinDate(u.joined_at)}</div>
                        </div>
                        {sent ? (
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#987f87" }}>Menunggu…</span>
                        ) : (
                          <button type="button" className="btn" disabled={friendActing[u.id]} onClick={() => void friendAction("/api/friends/request", { friend_id: u.id }, u.id, "Permintaan teman dikirim!")} style={{ padding: "6px 12px" }}>＋ Tambah</button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
