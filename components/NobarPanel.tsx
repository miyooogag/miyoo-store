// Nobar Bareng — nonton YouTube bareng di dalam toko.
// Layar YouTube (play/pause/seek sinkron ke semua penonton), kursi bioskop
// dengan karakter pixel gacha yang DUDUK (sandaran menutupi kaki; kursi owner
// EMAS berefek), bubble chat di atas karakter pengirim, chat room.
// Polling room tiap 3 detik; heartbeat (POST join) tiap 15 detik selagi duduk.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { authedFetch } from "@/lib/auth-fetch";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { EMOJI_GIFTS } from "@/lib/gifts";
import { NOBAR_GIFS, OWNER_EXPRESSIONS, OWNER_EXPR_LABELS, ownerExprUrl, OWNER_TALK_URL } from "@/lib/nobar";
import { rupiahToCoins } from "@/lib/coins";

type Room = { video_id: string | null; is_playing: boolean; position: number; updated_at: string | null };
type Seat = { user_id: string; name: string; character_idx: number; char_url: string; avatar_url: string | null; is_owner: boolean; expression: string | null };
type Msg = { id: string; user_id: string; name: string; message: string; gif_url: string | null; created_at: string };
type Me = { loggedIn: boolean; isOwner: boolean; character_idx: number | null; char_url: string | null; expression: string | null };
type Bubble = { message: string; gif_url: string | null };
type GiftEvent = { id: string; sender_id: string; sender_name: string; recipient_id: string; recipient_name: string; gift_key: string; gift_label: string; emoji: string; created_at: string };
type Product = { id: string; name: string; price: number; image_url: string | null; slug: string };

const MAX_SEATS = 16;

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function NobarPanel() {
  const [room, setRoom] = useState<Room | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [videoInput, setVideoInput] = useState("");
  const [videoMsg, setVideoMsg] = useState("");
  const [settingVideo, setSettingVideo] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState("");
  const [myChar, setMyChar] = useState<{ idx: number; url: string } | null>(null);
  const [gachaMsg, setGachaMsg] = useState("");
  const [joining, setJoining] = useState(false);
  const [bubbles, setBubbles] = useState<Record<string, Bubble>>({});
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [gifLink, setGifLink] = useState("");
  const [sendingGif, setSendingGif] = useState(false);
  const [walkinIds, setWalkinIds] = useState<Set<string>>(new Set());
  const [apiReady, setApiReady] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [playerError, setPlayerError] = useState("");
  // Hadiah
  const [giftRecipient, setGiftRecipient] = useState<Seat | null>(null);
  const [giftTab, setGiftTab] = useState<"emoji" | "produk">("emoji");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [giftMsg, setGiftMsg] = useState("");
  const [giftOrder, setGiftOrder] = useState<{ code: string; label: string } | null>(null);
  const [giftPayWith, setGiftPayWith] = useState<"coin" | "dana">("coin");
  const [coins, setCoins] = useState<number | null>(null);

  const loadCoins = useCallback(async () => {
    try {
      const res = await authedFetch("/api/wallet");
      const body = await res.json().catch(() => null);
      if (res.ok && body && typeof body.balance === "number") setCoins(body.balance);
    } catch {}
  }, []);
  const [sendingGift, setSendingGift] = useState(false);
  const [giftFlies, setGiftFlies] = useState<Record<string, { emoji: string; key: string }>>({});
  // Ekspresi owner (ketuk manual) + mulut ngomong pas chat
  const [showExprPicker, setShowExprPicker] = useState(false);
  const [myExpr, setMyExpr] = useState("normal");
  const [ownerTalking, setOwnerTalking] = useState(false);
  const [talkTick, setTalkTick] = useState(false);

  const playerRef = useRef<any>(null);
  const playerDivRef = useRef<HTMLDivElement>(null);
  const currentVideoRef = useRef<string | null>(null);
  const lastAppliedRef = useRef<string | null>(null);
  const seenSeatIds = useRef<Set<string>>(new Set());
  const seenMsgIds = useRef<Set<string>>(new Set());
  const seenGiftIds = useRef<Set<string>>(new Set());
  const bubbleTimers = useRef<Record<string, number>>({});
  const giftFlyTimers = useRef<Record<string, number>>({});
  const talkTimer = useRef<number | null>(null);
  const chatListRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<Room | null>(null);
  roomRef.current = room;

  // --- muat room (polling 3 detik) ---
  const loadRoom = useCallback(async () => {
    try {
      const res = await authedFetch("/api/nobar");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat nobar.");
      setRoom(body.room as Room);
      const list = (body.seats ?? []) as Seat[];
      const prev = seenSeatIds.current;
      const fresh = new Set(list.map((s) => s.user_id).filter((id) => !prev.has(id)));
      if (fresh.size > 0) setWalkinIds(fresh);
      seenSeatIds.current = new Set(list.map((s) => s.user_id));
      setSeats(list);
      const msgs = (body.messages ?? []) as Msg[];
      const newMsgs = msgs.filter((m) => !seenMsgIds.current.has(m.id));
      if (newMsgs.length > 0) {
        // Pesan baru dari owner → mulut karakternya ngomong 5 detik.
        const ownerSeat = (list as Seat[]).find((s) => s.is_owner);
        if (ownerSeat && newMsgs.some((m) => m.user_id === ownerSeat.user_id)) {
          setOwnerTalking(true);
          if (talkTimer.current) window.clearTimeout(talkTimer.current);
          talkTimer.current = window.setTimeout(() => setOwnerTalking(false), 5000);
        }
        setBubbles((prevB) => {
          const next = { ...prevB };
          for (const m of newMsgs) {
            next[m.user_id] = { message: m.message, gif_url: m.gif_url ?? null };
            if (bubbleTimers.current[m.user_id]) window.clearTimeout(bubbleTimers.current[m.user_id]);
            bubbleTimers.current[m.user_id] = window.setTimeout(() => {
              setBubbles((b) => {
                const n = { ...b };
                delete n[m.user_id];
                return n;
              });
            }, 5000);
          }
          return next;
        });
      }
      seenMsgIds.current = new Set(msgs.map((m) => m.id));
      setMessages(msgs);
      // Hadiah emoji baru (60 detik terakhir) → animasi hadiah terbang di kursi penerima.
      const giftEvents = (body.recent_gifts ?? []) as GiftEvent[];
      const newGifts = giftEvents.filter((g) => !seenGiftIds.current.has(g.id));
      if (newGifts.length > 0) {
        setGiftFlies((prevF) => {
          const next = { ...prevF };
          for (const g of newGifts) {
            next[g.recipient_id] = { emoji: g.emoji, key: g.id };
            if (giftFlyTimers.current[g.recipient_id]) window.clearTimeout(giftFlyTimers.current[g.recipient_id]);
            giftFlyTimers.current[g.recipient_id] = window.setTimeout(() => {
              setGiftFlies((f) => {
                const n = { ...f };
                delete n[g.recipient_id];
                return n;
              });
            }, 3000);
          }
          return next;
        });
      }
      seenGiftIds.current = new Set(giftEvents.map((g) => g.id));
      setMe(body.me as Me);
      if (body.me?.character_idx && body.me?.char_url) {
        setMyChar({ idx: body.me.character_idx, url: body.me.char_url });
      }
      if (body.me?.isOwner && typeof body.me?.expression === "string") {
        setMyExpr(body.me.expression || "normal");
      }
      setLoadError("");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat nobar.");
    }
  }, []);

  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => setMyId(data.user?.id ?? null)).catch(() => {});
    loadRoom();
    const t = window.setInterval(loadRoom, 3000);
    return () => {
      window.clearInterval(t);
      Object.values(bubbleTimers.current).forEach((id) => window.clearTimeout(id));
      Object.values(giftFlyTimers.current).forEach((id) => window.clearTimeout(id));
      if (talkTimer.current) window.clearTimeout(talkTimer.current);
    };
  }, [loadRoom]);

  // Mulut ngomong: selagi ownerTalking, gambar mulut buka-tutup tiap 160ms.
  useEffect(() => {
    if (!ownerTalking) return;
    const t = window.setInterval(() => setTalkTick((v) => !v), 160);
    return () => window.clearInterval(t);
  }, [ownerTalking]);

  // Auto-scroll chat ke bawah saat ada pesan baru.
  useEffect(() => {
    const el = chatListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // --- heartbeat kursi (tiap 15 detik selagi duduk) ---
  const joined = !!myId && seats.some((s) => s.user_id === myId);
  useEffect(() => {
    if (!joined) return;
    const t = window.setInterval(() => {
      authedFetch("/api/nobar/join", { method: "POST" }).catch(() => {});
    }, 15000);
    return () => window.clearInterval(t);
  }, [joined]);

  // --- YouTube IFrame API ---
  useEffect(() => {
    if (window.YT?.Player) {
      setApiReady(true);
      return;
    }
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = () => setApiReady(true);
  }, []);

  const postState = useCallback(async (patch: { video?: string; is_playing?: boolean; position?: number }) => {
    try {
      await authedFetch("/api/nobar/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    } catch {}
  }, []);

  const handlePlayerState = useCallback(
    (e: { data: number }) => {
      const p = playerRef.current;
      if (!p) return;
      if (e.data === 1) {
        void postState({ is_playing: true, position: p.getCurrentTime() });
      } else if (e.data === 2) {
        void postState({ is_playing: false, position: p.getCurrentTime() });
      } else if (e.data === 0) {
        void postState({ is_playing: false, position: 0 });
      }
    },
    [postState]
  );

  const createPlayer = useCallback(
    (videoId: string) => {
      if (!window.YT?.Player || !playerDivRef.current || playerRef.current) return;
      setPlayerError("");
      playerRef.current = new window.YT.Player(playerDivRef.current, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: () => setPlayerReady(true),
          onStateChange: handlePlayerState,
          onError: () => setPlayerError("Video tidak bisa diputar. Coba link YouTube lain."),
        },
      });
      currentVideoRef.current = videoId;
    },
    [handlePlayerState]
  );

  // Buat player saat video pertama muncul.
  useEffect(() => {
    if (apiReady && room?.video_id && !playerRef.current) createPlayer(room.video_id);
  }, [apiReady, room?.video_id, createPlayer]);

  // Terapkan status room ke player (sinkronisasi).
  useEffect(() => {
    if (!room || !room.video_id) return;
    const p = playerRef.current;
    if (!p || !playerReady) return;
    if (room.video_id !== currentVideoRef.current) {
      const expected = room.is_playing
        ? room.position + (room.updated_at ? (Date.now() - new Date(room.updated_at).getTime()) / 1000 : 0)
        : room.position;
      try {
        if (room.is_playing) p.loadVideoById({ videoId: room.video_id, startSeconds: Math.max(0, expected) });
        else p.cueVideoById({ videoId: room.video_id, startSeconds: Math.max(0, room.position) });
      } catch {}
      currentVideoRef.current = room.video_id;
      lastAppliedRef.current = room.updated_at;
      return;
    }
    if (room.updated_at === lastAppliedRef.current) return;
    lastAppliedRef.current = room.updated_at;
    try {
      const state = p.getPlayerState() as number;
      const expected = room.is_playing
        ? room.position + (room.updated_at ? (Date.now() - new Date(room.updated_at).getTime()) / 1000 : 0)
        : room.position;
      if (room.is_playing && state !== 1) p.playVideo();
      if (!room.is_playing && state === 1) p.pauseVideo();
      if (state === 1 || state === 2) {
        const cur = p.getCurrentTime() as number;
        if (Math.abs(cur - expected) > 2.5) p.seekTo(Math.max(0, expected), true);
      }
    } catch {}
  }, [room, playerReady]);

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy?.();
      } catch {}
    };
  }, []);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      const state = p.getPlayerState() as number;
      if (state === 1) p.pauseVideo();
      else p.playVideo();
    } catch {}
  }, []);

  const handleSetVideo = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!videoInput.trim()) return;
      setVideoMsg("");
      setSettingVideo(true);
      try {
        const res = await authedFetch("/api/nobar/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ video: videoInput.trim() }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal memasang video.");
        setVideoInput("");
        setVideoMsg("Video dipasang! Semua penonton ikut nonton yang sama.");
        await loadRoom();
      } catch (err) {
        setVideoMsg(err instanceof Error ? err.message : "Gagal memasang video.");
      } finally {
        setSettingVideo(false);
      }
    },
    [videoInput, loadRoom]
  );

  const handleJoin = useCallback(async () => {
    setJoining(true);
    try {
      const res = await authedFetch("/api/nobar/join", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal gabung nobar.");
      setMyChar({ idx: body.character_idx, url: body.char_url });
      await loadRoom();
    } catch (err) {
      setGachaMsg(err instanceof Error ? err.message : "Gagal gabung nobar.");
    } finally {
      setJoining(false);
    }
  }, [loadRoom]);

  const handleGacha = useCallback(async () => {
    setGachaMsg("");
    try {
      const res = await authedFetch("/api/nobar/gacha", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal gacha.");
      setMyChar({ idx: body.character_idx, url: body.char_url });
      setGachaMsg(`Dapat karakter #${body.character_idx}!`);
      await loadRoom();
    } catch (err) {
      setGachaMsg(err instanceof Error ? err.message : "Gagal gacha.");
    }
  }, [loadRoom]);

  const handleSetExpression = useCallback(
    async (expr: string) => {
      if (expr === myExpr) {
        setShowExprPicker(false);
        return;
      }
      try {
        const res = await authedFetch("/api/nobar/expression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expression: expr }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal ganti ekspresi.");
        setMyExpr(expr);
        setShowExprPicker(false);
        await loadRoom();
      } catch (err) {
        setGachaMsg(err instanceof Error ? err.message : "Gagal ganti ekspresi.");
      }
    },
    [myExpr, loadRoom]
  );

  const openGiftPicker = useCallback(
    (seat: Seat) => {
      setGiftRecipient(seat);
      setGiftMsg("");
      setGiftOrder(null);
      setGiftTab("emoji");
      void loadCoins();
      if (!productsLoaded) {
        fetch("/api/products")
          .then((r) => r.json())
          .then((b) => {
            setProducts((b.products ?? []) as Product[]);
            setProductsLoaded(true);
          })
          .catch(() => {});
      }
    },
    [productsLoaded, loadCoins]
  );

  const handleSendEmojiGift = useCallback(
    async (giftKey: string) => {
      if (!giftRecipient || sendingGift) return;
      setGiftMsg("");
      setSendingGift(true);
      try {
        const res = await authedFetch("/api/gifts/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipient_id: giftRecipient.user_id, gift_type: "emoji", gift_key: giftKey }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim hadiah.");
        setGiftMsg(`Hadiah ${body.gift_label} terkirim ke ${giftRecipient.name}! 🎁`);
        await loadRoom();
      } catch (err) {
        setGiftMsg(err instanceof Error ? err.message : "Gagal mengirim hadiah.");
      } finally {
        setSendingGift(false);
      }
    },
    [giftRecipient, sendingGift, loadRoom]
  );

  const handleSendProductGift = useCallback(
    async (product: Product) => {
      if (!giftRecipient || sendingGift) return;
      setGiftMsg("");
      setGiftOrder(null);
      setSendingGift(true);
      try {
        const res = await authedFetch("/api/gifts/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipient_id: giftRecipient.user_id, gift_type: "product", product_id: product.id, pay_with: giftPayWith }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim hadiah produk.");
        if (body.paid) {
          setGiftMsg(`Hadiah ${body.gift_label} terkirim ke ${giftRecipient.name}! 🎁`);
        } else {
          setGiftOrder({ code: body.order_code, label: body.gift_label });
          setGiftMsg(`Hadiah ${body.gift_label} dibuat untuk ${giftRecipient.name}. Bayar dulu biar hadiahnya terkirim.`);
        }
        await loadCoins();
        await loadRoom();
      } catch (err) {
        setGiftMsg(err instanceof Error ? err.message : "Gagal mengirim hadiah produk.");
      } finally {
        setSendingGift(false);
      }
    },
    [giftRecipient, sendingGift, loadRoom, giftPayWith, loadCoins]
  );

  const handleSendGif = useCallback(
    async (gifUrl: string) => {
      if (!gifUrl.trim() || sendingGif) return;
      setSendMsg("");
      setSendingGif(true);
      try {
        const res = await authedFetch("/api/nobar/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gif_url: gifUrl.trim() }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim GIF.");
        setShowGifPicker(false);
        setGifLink("");
        await loadCoins();
        await loadRoom();
      } catch (err) {
        setSendMsg(err instanceof Error ? err.message : "Gagal mengirim GIF.");
      } finally {
        setSendingGif(false);
      }
    },
    [sendingGif, loadRoom, loadCoins]
  );

  const handleSend = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!text.trim()) return;
      setSendMsg("");
      setSending(true);
      try {
        const res = await authedFetch("/api/nobar/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text.trim() }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim pesan.");
        setText("");
        await loadRoom();
      } catch (err) {
        setSendMsg(err instanceof Error ? err.message : "Gagal mengirim pesan.");
      } finally {
        setSending(false);
      }
    },
    [text, loadRoom]
  );

  const seatSlots: (Seat | null)[] = Array.from({ length: MAX_SEATS }, (_, i) => seats[i] ?? null);
  const rows: (Seat | null)[][] = [seatSlots.slice(0, 8), seatSlots.slice(8, 16)];

  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <span className="pill">NOBAR BARENG</span>
        <h1 style={{ fontSize: 30, margin: "9px 0 4px" }}>Nobar Bareng 🎬</h1>
        <p style={{ margin: "0 0 16px", color: "#6b4a45" }}>
          Nonton YouTube bareng di dalam toko — play, pause, dan seek ngikut semua penonton. Duduk di kursi bioskop pakai karakter pixel gacha-mu, chat-nya muncul jadi bubble di atas karaktermu.
        </p>

        {loadError ? (
          <div className="card" style={{ padding: 16, marginBottom: 12 }}>
            <p style={{ margin: 0 }}>{loadError}</p>
            <button className="btn" type="button" onClick={loadRoom} style={{ marginTop: 12 }}>Coba lagi</button>
          </div>
        ) : null}

        {/* Layar YouTube */}
        <div className="nobar-screen">
          <div className="nobar-player-wrap">
            <div ref={playerDivRef} className="nobar-player" />
            {!room?.video_id ? (
              <div className="nobar-empty">
                <div style={{ fontSize: 40 }}>🎬</div>
                <div style={{ fontWeight: 800, marginTop: 6 }}>Belum ada video</div>
                <div style={{ fontSize: 13, opacity: 0.85 }}>Tempel link YouTube di bawah buat mulai nobar.</div>
              </div>
            ) : null}
          </div>
          <div className="nobar-controls">
            <button className="btn" type="button" onClick={togglePlay} disabled={!room?.video_id || !playerReady}>
              {room?.is_playing ? "⏸ Pause" : "▶ Play"}
            </button>
            {room?.video_id ? (
              <a className="btn secondary" href={`https://www.youtube.com/watch?v=${room.video_id}`} target="_blank" rel="noreferrer">
                ▶ Buka di YouTube ↗
              </a>
            ) : null}
            <form onSubmit={handleSetVideo} style={{ display: "flex", gap: 8, flex: 1, minWidth: 200 }}>
              <input
                value={videoInput}
                onChange={(e) => setVideoInput(e.target.value)}
                placeholder="Tempel link YouTube…"
                aria-label="Link YouTube"
                style={{ flex: 1 }}
              />
              <button className="btn" type="submit" disabled={settingVideo || !videoInput.trim()}>
                {settingVideo ? "…" : "Pasang video"}
              </button>
            </form>
          </div>
          {playerError ? <p style={{ margin: "8px 0 0", fontSize: 14, color: "#b3261e" }}>{playerError}</p> : null}
          {videoMsg ? <p style={{ margin: "8px 0 0", fontSize: 14 }}>{videoMsg}</p> : null}
        </div>

        {/* Gabung + karakterku */}
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          {!me?.loggedIn ? (
            <div>
              <p style={{ margin: "0 0 12px" }}>Login dulu untuk gabung nobar dan dapat karakter gacha.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <Link href="/login" className="btn">Masuk</Link>
                <Link href="/login" className="btn secondary">Daftar</Link>
              </div>
            </div>
          ) : (
            <>
            <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
              {myChar ? (
                <img
                  src={me?.isOwner ? ownerExprUrl(myExpr) : myChar.url}
                  alt={me?.isOwner ? `Karakter (${OWNER_EXPR_LABELS[myExpr as keyof typeof OWNER_EXPR_LABELS] ?? "Biasa"})` : `Karakter #${myChar.idx}`}
                  style={{ width: 56, imageRendering: "pixelated" }}
                />
              ) : null}
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 800 }}>{myChar ? (me?.isOwner ? "Karaktermu" : `Karaktermu #${myChar.idx}`) : "Kamu belum punya karakter"}</div>
                <div style={{ fontSize: 13, color: "#6b4a45" }}>
                  {joined
                    ? "Kamu sudah duduk di kursi bioskop ✓"
                    : "Gabung nobar buat duduk di kursi — karakter di-roll gratis dari 49 karakter pixel."}
                </div>
                {gachaMsg ? <div style={{ fontSize: 13, marginTop: 4 }}>{gachaMsg}</div> : null}
              </div>
              {me?.isOwner ? (
                <button className="btn secondary" type="button" onClick={() => setShowExprPicker((v) => !v)}>
                  😀 Ekspresi
                </button>
              ) : null}
              {myChar && !me?.isOwner ? (
                <button className="btn secondary" type="button" onClick={handleGacha}>🎲 Gacha lagi</button>
              ) : null}
              {!joined ? (
                <button className="btn" type="button" onClick={handleJoin} disabled={joining}>
                  {joining ? "…" : "🎬 Gabung Nobar"}
                </button>
              ) : null}
            </div>
            {me?.isOwner && showExprPicker ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 12 }}>
                {OWNER_EXPRESSIONS.map((expr) => (
                  <button
                    key={expr}
                    type="button"
                    onClick={() => void handleSetExpression(expr)}
                    className="nobar-gifpick"
                    style={myExpr === expr ? { borderColor: "#FFD700", background: "#fff8dc" } : undefined}
                    title={OWNER_EXPR_LABELS[expr]}
                  >
                    <img src={ownerExprUrl(expr)} alt={OWNER_EXPR_LABELS[expr]} style={{ height: 72, objectFit: "contain", imageRendering: "pixelated" }} />
                    <span>{OWNER_EXPR_LABELS[expr]}</span>
                  </button>
                ))}
              </div>
            ) : null}
            </>
          )}
        </div>

        {/* Kursi bioskop */}
        <div className="nobar-cinema">
          <h2 style={{ color: "#FFD166", textAlign: "center", fontSize: 18, margin: "0 0 2px" }}>🎬 Kursi Bioskop</h2>
          <p style={{ color: "#cbb8e8", textAlign: "center", fontSize: 12, margin: "0 0 12px" }}>
            {seats.length === 0 ? "Belum ada yang duduk. Jadilah yang pertama!" : `${seats.length} penonton lagi nonton bareng`}
          </p>
          {rows.map((row, ri) => (
            <div key={ri} className="nobar-seatrow">
              {row.map((seat, si) =>
                seat ? (
                  <div key={seat.user_id} className={`nobar-seat${seat.is_owner ? " owner" : ""}${walkinIds.has(seat.user_id) ? " walkin" : ""}`}>
                    {seat.is_owner ? (
                      <>
                        <span className="nobar-spark s1">✦</span>
                        <span className="nobar-spark s2">✦</span>
                        <span className="nobar-spark s3">✦</span>
                      </>
                    ) : null}
                    {giftFlies[seat.user_id] ? (
                      <span key={giftFlies[seat.user_id].key} className="nobar-giftfly">{giftFlies[seat.user_id].emoji}</span>
                    ) : null}
                    {bubbles[seat.user_id] ? (
                      <div className="nobar-bubble">
                        {bubbles[seat.user_id].gif_url ? (
                          <img src={bubbles[seat.user_id].gif_url as string} alt="GIF" />
                        ) : (
                          bubbles[seat.user_id].message
                        )}
                      </div>
                    ) : null}
                    <img
                      className="nobar-char"
                      src={seat.is_owner ? (ownerTalking && talkTick ? OWNER_TALK_URL : ownerExprUrl(seat.expression ?? "normal")) : seat.char_url}
                      alt={seat.name}
                    />
                    <div className="nobar-chairback" />
                    <span className="nobar-name">{seat.name}{seat.is_owner ? " ★ OWNER" : ""}</span>
                    {me?.loggedIn && myId && seat.user_id !== myId ? (
                      <button type="button" className="nobar-giftbtn" onClick={() => openGiftPicker(seat)} aria-label={`Kirim hadiah ke ${seat.name}`} title={`Kirim hadiah ke ${seat.name}`}>
                        🎁
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <div key={`empty-${ri}-${si}`} className="nobar-seat empty">
                    <div className="nobar-chairback" />
                    <span className="nobar-name">kosong</span>
                  </div>
                )
              )}
            </div>
          ))}
          <p style={{ color: "#cbb8e8", textAlign: "center", fontSize: 11, margin: "4px 0 0" }}>
            Ketuk 🎁 di bawah kursi buat kirim hadiah ke penonton itu.
          </p>
        </div>

        {/* Picker hadiah */}
        {giftRecipient ? (
          <div className="card" style={{ padding: 16, marginTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>🎁 Kirim Hadiah ke {giftRecipient.name}</h3>
              <button type="button" className="btn secondary" onClick={() => setGiftRecipient(null)}>Tutup</button>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="button" className="btn" style={giftTab === "emoji" ? undefined : { background: "#fff", color: "#3B2320" }} onClick={() => setGiftTab("emoji")}>
                🎁 Emoji Gratis
              </button>
              <button type="button" className="btn" style={giftTab === "produk" ? undefined : { background: "#fff", color: "#3B2320" }} onClick={() => setGiftTab("produk")}>
                🛍️ Produk Toko
              </button>
            </div>
            {giftTab === "emoji" ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 12 }}>
                {EMOJI_GIFTS.map((g) => (
                  <button key={g.key} type="button" onClick={() => void handleSendEmojiGift(g.key)} disabled={sendingGift} className="nobar-gifpick">
                    <span style={{ fontSize: 26, display: "block" }}>{g.emoji}</span>
                    <span>{g.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <button type="button" className="btn" style={giftPayWith === "coin" ? undefined : { background: "#fff", color: "#3B2320" }} onClick={() => setGiftPayWith("coin")}>
                    🪙 Coin{coins !== null ? ` (${coins.toLocaleString("id-ID")})` : ""}
                  </button>
                  <button type="button" className="btn" style={giftPayWith === "dana" ? undefined : { background: "#fff", color: "#3B2320" }} onClick={() => setGiftPayWith("dana")}>
                    💰 DANA
                  </button>
                  {giftPayWith === "coin" && coins !== null && coins < 50 ? (
                    <Link href="/saldo" style={{ fontSize: 13, fontWeight: 700, color: "#DE4A5B" }}>Coin kurang? Isi coin →</Link>
                  ) : null}
                </div>
                {products.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 14 }}>Belum ada produk di toko.</p>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                    {products.map((p) => {
                      const coinPrice = rupiahToCoins(Number(p.price));
                      const notEnough = giftPayWith === "coin" && coins !== null && coins < coinPrice;
                      return (
                        <button key={p.id} type="button" onClick={() => void handleSendProductGift(p)} disabled={sendingGift || notEnough} className="nobar-gifpick" style={{ textAlign: "left" }}>
                          {p.image_url ? <img src={p.image_url} alt={p.name} style={{ height: 64, objectFit: "cover" }} /> : null}
                          <span>{p.name}</span>
                          <span style={{ color: "#DE4A5B" }}>{giftPayWith === "coin" ? `${coinPrice.toLocaleString("id-ID")} 🪙` : `Rp${Number(p.price).toLocaleString("id-ID")}`}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p style={{ fontSize: 12, color: "#987f87", margin: "8px 0 0" }}>
                  {giftPayWith === "coin"
                    ? `Bayar pakai coin — hadiah langsung terkirim ke profil ${giftRecipient.name}.`
                    : `Bayar pakai DANA — hadiah masuk ke profil ${giftRecipient.name} setelah dibayar.`}
                </p>
              </div>
            )}
            {giftMsg ? <p style={{ margin: "12px 0 0", fontSize: 14 }}>{giftMsg}</p> : null}
            {giftOrder ? (
              <p style={{ margin: "8px 0 0", fontSize: 14 }}>
                <Link href={`/orders/${giftOrder.code}`} className="btn">Bayar {giftOrder.label} →</Link>
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Chat room */}
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>💬 Chat Room</h3>
          <div ref={chatListRef} className="nobar-chatlog">
            {messages.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: "#987f87" }}>Belum ada pesan. Sapa yang lagi nonton!</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} style={{ fontSize: 14, marginBottom: 8, wordBreak: "break-word" }}>
                  <b style={{ color: "#DE4A5B" }}>{m.name}:</b>{" "}
                  {m.message ? <span>{m.message}</span> : null}
                  {m.gif_url ? <img src={m.gif_url} alt="GIF" className="nobar-gif" /> : null}
                </div>
              ))
            )}
          </div>
          {me?.loggedIn ? (
            <>
              <form onSubmit={handleSend} style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Tulis pesan… (maks 200 karakter)"
                  maxLength={200}
                  style={{ flex: 1 }}
                />
                <button className="btn secondary" type="button" onClick={() => { setShowGifPicker((v) => !v); void loadCoins(); }} aria-label="Pilih GIF">
                  🎞️ GIF
                </button>
                <button className="btn" type="submit" disabled={sending || !text.trim()}>
                  {sending ? "…" : "Kirim"}
                </button>
              </form>
              {showGifPicker ? (
                <div className="nobar-gifpicker">
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                    Pilih GIF — GIF berefek 🪙 5 coin (Rp100), sisanya gratis{coins !== null ? ` · Coin kamu: ${coins.toLocaleString("id-ID")} 🪙` : ""}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                    {NOBAR_GIFS.map((g) => (
                      <button key={g.url} type="button" onClick={() => void handleSendGif(g.url)} disabled={sendingGif || (g.cost > 0 && coins !== null && coins < g.cost)} className="nobar-gifpick" title={g.label}>
                        <img src={g.preview} alt={g.label} />
                        <span>{g.label}</span>
                        <span style={{ fontSize: 11, fontWeight: 800, color: g.cost > 0 ? "#DE4A5B" : "#2e7d32" }}>{g.cost > 0 ? `🪙 ${g.cost}` : "Gratis"}</span>
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendGif(gifLink);
                    }}
                    style={{ display: "flex", gap: 8, marginTop: 10 }}
                  >
                    <input
                      value={gifLink}
                      onChange={(e) => setGifLink(e.target.value)}
                      placeholder="Atau tempel link GIF…"
                      aria-label="Link GIF"
                      style={{ flex: 1 }}
                    />
                    <button className="btn secondary" type="submit" disabled={sendingGif || !gifLink.trim()}>Kirim GIF</button>
                  </form>
                </div>
              ) : null}
            </>
          ) : (
            <p style={{ margin: "10px 0 0", fontSize: 14 }}>
              <Link href="/login">Login dulu</Link> untuk chat di room nobar.
            </p>
          )}
          {sendMsg ? <p style={{ margin: "10px 0 0", fontSize: 14 }}>{sendMsg}</p> : null}
          <p style={{ margin: "10px 0 0", fontSize: 12, color: "#987f87" }}>Pesan di room nobar otomatis terhapus setelah 1 menit.</p>
        </div>
      </main>
    </>
  );
}
