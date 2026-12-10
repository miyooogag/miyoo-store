// Panel Giveaway MIYOO STORE — client component.
// Peserta WAJIB login (akun pembeli). Owner mengundi lewat animasi slot machine:
// 3 reel (2x Canva Invite 1 Bulan, 1x Alight Motion Pro 1 Tahun) memutar nama
// peserta makin pelan lalu berhenti di nama pemenang, dilanjutkan confetti.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { authedFetch } from "@/lib/auth-fetch";

type Prize = { label: string; winners: number };
type GiveawayData = {
  giveaway: { id: string; title: string; prizes: Prize[]; status: string; drawn_at: string | null } | null;
  entries: { id: string; name: string }[];
  count: number;
  winners: { prize_label: string; prize_slot: number; name: string; whatsapp?: string | null }[];
  isOwner: boolean;
  loggedIn: boolean;
  joined: boolean;
};

const CONFETTI_COLORS = ["#DE4A5B", "#F39C3D", "#FDF3E1", "#7ED6A5", "#7FB8F0", "#C084FC", "#F472B6"];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function GiveawayPanel() {
  const [data, setData] = useState<GiveawayData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [formMsg, setFormMsg] = useState("");
  const [joining, setJoining] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState("");
  const [reelNames, setReelNames] = useState<string[]>(["?", "?", "?"]);
  const [landed, setLanded] = useState<boolean[]>([false, false, false]);
  const [showConfetti, setShowConfetti] = useState(false);
  const spinningRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await authedFetch("/api/giveaway");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat giveaway.");
      setData(body as GiveawayData);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat giveaway.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reel yang sudah berhenti menampilkan pemenang; yang belum, menampilkan nama acak.
  const spinReel = useCallback(
    async (slot: number, winnerName: string, names: string[]) => {
      let delay = 60;
      const startedAt = Date.now();
      while (Date.now() - startedAt < 2600) {
        const pick = names[Math.floor(Math.random() * names.length)];
        setReelNames((prev) => prev.map((n, i) => (i === slot ? pick : n)));
        await sleep(delay);
        delay = Math.min(delay * 1.25, 320);
      }
      setReelNames((prev) => prev.map((n, i) => (i === slot ? winnerName : n)));
      setLanded((prev) => prev.map((v, i) => (i === slot ? true : v)));
    },
    []
  );

  const handleDraw = useCallback(async () => {
    if (!data || spinningRef.current) return;
    spinningRef.current = true;
    setDrawing(true);
    setDrawError("");
    setShowConfetti(false);
    setLanded([false, false, false]);
    try {
      const res = await authedFetch("/api/giveaway/draw", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal mengundi.");
      const winners = (body.winners ?? []) as { prize_label: string; prize_slot: number; name: string; whatsapp?: string | null }[];
      const names = (data.entries ?? []).map((e) => e.name);
      for (const w of [...winners].sort((a, b) => a.prize_slot - b.prize_slot)) {
        await spinReel(w.prize_slot, w.name, names);
        await sleep(350);
      }
      setShowConfetti(true);
      await load();
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : "Gagal mengundi.");
    } finally {
      setDrawing(false);
      spinningRef.current = false;
    }
  }, [data, load, spinReel]);

  const handleJoin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFormMsg("");
      setJoining(true);
      try {
        const res = await authedFetch("/api/giveaway", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, whatsapp }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal ikut giveaway.");
        setFormMsg("🎉 Kamu sudah ikut! Semoga beruntung ya.");
        await load();
      } catch (err) {
        setFormMsg(err instanceof Error ? err.message : "Gagal ikut giveaway.");
      } finally {
        setJoining(false);
      }
    },
    [name, whatsapp, load]
  );

  const giveaway = data?.giveaway ?? null;
  const prizes = giveaway?.prizes ?? [];
  const totalWinners = prizes.reduce((n, p) => n + (Number(p.winners) || 0), 0);
  const isDrawn = giveaway?.status === "drawn";
  const winners = data?.winners ?? [];
  const winnerBySlot = new Map(winners.map((w) => [w.prize_slot, w]));

  // Label tiap reel sesuai urutan hadiah: 2x Canva, 1x Alight Motion.
  const reelLabels: string[] = [];
  prizes.forEach((p) => {
    for (let i = 0; i < (Number(p.winners) || 0); i++) reelLabels.push(p.label);
  });

  return (
    <>
      <style>{`
        @keyframes confetti-fall { 0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; } 100% { transform: translateY(105vh) rotate(720deg); opacity: 0.9; } }
        @keyframes reel-glow { 0%,100% { box-shadow: 0 0 0 2px #F39C3D, 0 0 18px rgba(243,156,61,.45); } 50% { box-shadow: 0 0 0 3px #DE4A5B, 0 0 28px rgba(222,74,91,.55); } }
        .reel-landed { animation: reel-glow 1s ease-in-out infinite; }
      `}</style>
      <Header />
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {showConfetti && (
          <div aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 50 }}>
            {Array.from({ length: 42 }).map((_, i) => (
              <span
                key={i}
                style={{
                  position: "absolute",
                  top: -12,
                  left: `${(i * 37) % 100}%`,
                  width: 9,
                  height: 14,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  borderRadius: 2,
                  animation: `confetti-fall ${2.6 + (i % 5) * 0.45}s linear ${(i % 9) * 0.22}s forwards`,
                }}
              />
            ))}
          </div>
        )}

        <span className="pill">GIVEAWAY</span>
        <h1 style={{ fontSize: 30, margin: "9px 0 4px" }}>🎁 {giveaway?.title ?? "Giveaway MIYOO STORE"}</h1>
        <p style={{ margin: "0 0 16px", color: "#6b4a45" }}>
          Ikut undian berhadiah akun premium — pemenang diundi live di halaman ini pakai slot machine. Wajib login dulu ya.
        </p>

        {loadError ? (
          <div className="card" style={{ padding: 16 }}>
            <p style={{ margin: 0 }}>{loadError}</p>
            <button className="btn" type="button" onClick={load} style={{ marginTop: 12 }}>Coba lagi</button>
          </div>
        ) : !data ? (
          <p>Memuat giveaway…</p>
        ) : !giveaway ? (
          <div className="card" style={{ padding: 16 }}>
            <p style={{ margin: 0 }}>Belum ada giveaway saat ini. Pantau terus ya!</p>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 16 }}>
              {prizes.map((p) => (
                <div key={p.label} className="card" style={{ padding: 16, textAlign: "center" }}>
                  <div style={{ fontSize: 34 }}>🎁</div>
                  <strong style={{ display: "block", fontSize: 17, marginTop: 6 }}>{p.label}</strong>
                  <span style={{ color: "#987f87", fontSize: 13 }}>{p.winners} pemenang</span>
                </div>
              ))}
              <div className="card" style={{ padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 34 }}>👥</div>
                <strong style={{ display: "block", fontSize: 17, marginTop: 6 }}>{data.count} peserta</strong>
                <span style={{ color: "#987f87", fontSize: 13 }}>
                  {isDrawn ? "Giveaway sudah diundi" : "Giveaway masih dibuka"}
                </span>
              </div>
            </div>

            {/* Slot machine */}
            <div className="card" style={{ padding: 18, marginBottom: 16, textAlign: "center", background: "#3B2320", color: "#FDF3E1" }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 20, color: "#FDF3E1" }}>🎰 Slot Machine Pemenang</h2>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                {reelLabels.map((label, i) => (
                  <div key={i} style={{ minWidth: 150, flex: "1 1 150px", maxWidth: 220 }}>
                    <div style={{ fontSize: 12, color: "#F3D9A4", marginBottom: 6 }}>{label}</div>
                    <div
                      className={landed[i] ? "reel-landed" : ""}
                      style={{
                        background: "#FFF7E8",
                        color: "#3B2320",
                        borderRadius: 14,
                        padding: "18px 10px",
                        fontSize: 20,
                        fontWeight: 800,
                        minHeight: 62,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: landed[i] ? "2px solid #F39C3D" : "2px solid #F3D9A4",
                      }}
                    >
                      {winnerBySlot.get(i)?.name ?? reelNames[i] ?? "?"}
                    </div>
                  </div>
                ))}
              </div>
              {data.isOwner && !isDrawn ? (
                <div style={{ marginTop: 16 }}>
                  <button className="btn" type="button" onClick={handleDraw} disabled={drawing || data.count < totalWinners} style={{ background: "#F39C3D", color: "#3B2320" }}>
                    {drawing ? "Mengundi…" : "🎰 Undi Pemenang"}
                  </button>
                  {data.count < totalWinners ? (
                    <p style={{ fontSize: 13, margin: "8px 0 0", color: "#F3D9A4" }}>
                      Butuh {totalWinners} peserta untuk mengundi (baru {data.count}).
                    </p>
                  ) : null}
                  {drawError ? <p style={{ color: "#ffb4b4", fontSize: 13, margin: "8px 0 0" }}>{drawError}</p> : null}
                </div>
              ) : null}
              {isDrawn && winners.length > 0 ? (
                <p style={{ margin: "16px 0 0", fontSize: 15 }}>🎉 Selamat untuk para pemenang di bawah ini!</p>
              ) : null}
            </div>

            {/* Pemenang */}
            {isDrawn && winners.length > 0 ? (
              <div className="card" style={{ padding: 18, marginBottom: 16 }}>
                <h2 style={{ margin: "0 0 12px", fontSize: 20 }}>🏆 Pemenang</h2>
                <div style={{ display: "grid", gap: 10 }}>
                  {winners.map((w) => (
                    <div key={w.prize_slot} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", background: "#FFF7E8", borderRadius: 12, padding: "10px 14px" }}>
                      <span>
                        <strong>{w.name}</strong>
                        <span style={{ display: "block", fontSize: 13, color: "#987f87" }}>{w.prize_label}</span>
                      </span>
                      {data.isOwner && w.whatsapp ? (
                        <a className="btn" href={`https://wa.me/${w.whatsapp}`} target="_blank" rel="noreferrer" style={{ background: "#25D366", color: "#fff", textDecoration: "none", padding: "8px 12px" }}>
                          Chat WA
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Ikut giveaway */}
            {!isDrawn ? (
              <div className="card" style={{ padding: 18 }}>
                <h2 style={{ margin: "0 0 12px", fontSize: 20 }}>Ikut Giveaway</h2>
                {!data.loggedIn ? (
                  <div>
                    <p style={{ margin: "0 0 12px" }}>Login dulu untuk ikut giveaway — 1 akun cuma bisa ikut 1 kali ya.</p>
                    <div style={{ display: "flex", gap: 10 }}>
                      <Link href="/login" className="btn">Masuk</Link>
                      <Link href="/login" className="btn secondary">Daftar</Link>
                    </div>
                  </div>
                ) : data.joined ? (
                  <p style={{ margin: 0 }}>🎉 Kamu sudah ikut! Semoga beruntung ya. Pemenang akan diundi di halaman ini.</p>
                ) : (
                  <form onSubmit={handleJoin} style={{ display: "grid", gap: 10 }}>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span>Nama</span>
                      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kamu" required minLength={2} />
                    </label>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span>Nomor WhatsApp</span>
                      <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="08xxxxxxxxxx" inputMode="tel" required />
                    </label>
                    <button className="btn" type="submit" disabled={joining}>{joining ? "Mendaftarkan…" : "🎁 Ikut Giveaway"}</button>
                    {formMsg ? <p style={{ margin: 0, fontSize: 14 }}>{formMsg}</p> : null}
                    <p style={{ margin: 0, fontSize: 13, color: "#987f87" }}>1 akun = 1 entri. Nomor WA dipakai owner untuk menghubungi pemenang.</p>
                  </form>
                )}
              </div>
            ) : null}

            {/* Daftar peserta */}
            {data.entries.length > 0 ? (
              <div className="card" style={{ padding: 18, marginTop: 16 }}>
                <h2 style={{ margin: "0 0 12px", fontSize: 20 }}>Peserta ({data.count})</h2>
                <p style={{ margin: 0, lineHeight: 1.9 }}>
                  {data.entries.map((e) => e.name).join(" · ")}
                </p>
              </div>
            ) : null}
          </>
        )}
      </main>
    </>
  );
}
