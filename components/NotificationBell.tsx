// Lonceng notifikasi web (di dalam web saja, bukan push HP).
// - Mengambil notifikasi dari /api/notifications (broadcast produk +
//   tertarget untuk user/guest ini), polling 15 detik + percobaan realtime
//   Supabase postgres_changes (gagal diam-diam bila channel belum aktif).
// - Badge = jumlah belum dibaca. Membuka daftar menandai sudah dibaca:
//   * baris TERTARGET -> POST /api/notifications/read (update is_read di DB)
//   * baris BROADCAST (recipient NULL) -> id-nya disimpan di localStorage
//     per perangkat (`miyoo-read-broadcast`), karena satu baris broadcast
//     dibaca oleh banyak pembeli — TIDAK boleh update is_read di DB untuk
//     semua orang. Pilihan ini didokumentasikan di sini & di API route.
// - Jalan untuk pembeli LOGIN maupun TAMU (guest_id dari lib/guest.ts).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";
import { supabaseBrowser } from "@/lib/supabase-browser";

export type Notif = {
  id: string;
  recipient_user_id: string | null;
  recipient_guest_id: string | null;
  type: "product" | "chat" | "order" | "proof";
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

function notifIcon(type: Notif["type"]): string {
  if (type === "product") return "🛍️ ";
  if (type === "order") return "🧾 ";
  if (type === "proof") return "💳 ";
  return "💬 ";
}

const READ_KEY = "miyoo-read-broadcast";

function readBroadcastIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function saveBroadcastIds(ids: Set<string>) {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...ids].slice(-200)));
  } catch {}
}

export function useNotifications() {
  const [items, setItems] = useState<Notif[]>([]);
  const [readBroadcast, setReadBroadcast] = useState<Set<string>>(new Set());
  const timerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const guestId = getGuestId();
      const res = await authedFetch(`/api/notifications?guest_id=${encodeURIComponent(guestId)}`);
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.notifications)) setItems(data.notifications);
    } catch {}
  }, []);

  useEffect(() => {
    setReadBroadcast(readBroadcastIds());
    void load();
    timerRef.current = window.setInterval(load, 15000);
    // Realtime (best-effort): bila channel gagal, polling tetap jalan.
    let channel: ReturnType<typeof supabaseBrowser.channel> | null = null;
    try {
      channel = supabaseBrowser
        .channel("miyoo-notifications")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => void load())
        .subscribe();
    } catch {}
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (channel) void supabaseBrowser.removeChannel(channel);
    };
  }, [load]);

  const isBroadcast = (n: Notif) => !n.recipient_user_id && !n.recipient_guest_id;
  const unread = items.filter((n) => (isBroadcast(n) ? !readBroadcast.has(n.id) : !n.is_read));
  const unreadCount = unread.length;

  const markAllRead = useCallback(async () => {
    const targeted = items.filter((n) => !isBroadcast(n) && !n.is_read).map((n) => n.id);
    const broadcast = items.filter(isBroadcast).map((n) => n.id);
    if (broadcast.length) {
      const next = readBroadcastIds();
      broadcast.forEach((id) => next.add(id));
      saveBroadcastIds(next);
      setReadBroadcast(next);
    }
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (targeted.length) {
      try {
        const guestId = getGuestId();
        await authedFetch(`/api/notifications/read?guest_id=${encodeURIComponent(guestId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: targeted }),
        });
      } catch {}
    }
  }, [items]);

  return { items, unreadCount, markAllRead, reload: load };
}

export default function NotificationBell() {
  const { items, unreadCount, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="bell-btn"
        aria-label={unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Notifikasi"}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void markAllRead();
        }}
      >
        🔔
        {unreadCount > 0 ? <span className="bell-badge">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
      </button>
      {open ? (
        <div className="bell-panel" role="dialog" aria-label="Daftar notifikasi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderBottom: "2px solid #F2D7DD" }}>
            <strong>Notifikasi</strong>
            <button type="button" className="btn secondary" style={{ padding: "6px 12px" }} onClick={() => setOpen(false)}>Tutup</button>
          </div>
          {items.length === 0 ? (
            <p style={{ padding: "14px", margin: 0, fontSize: 13, color: "#8a6a72" }}>Belum ada notifikasi. Pesanan & chat baru akan muncul di sini.</p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 320, overflowY: "auto" }}>
              {items.map((n) => (
                <li key={n.id} style={{ borderBottom: "1px solid #FBE9EC", padding: "10px 12px" }}>
                  {n.link ? (
                    <Link href={n.link} onClick={() => setOpen(false)} style={{ display: "block" }}>
                      <strong style={{ fontSize: 13 }}>{notifIcon(n.type)}{n.title}</strong>
                      <span style={{ display: "block", fontSize: 12, color: "#8a6a72", marginTop: 2 }}>{n.body}</span>
                      <span style={{ display: "block", fontSize: 11, color: "#b08a92", marginTop: 2 }}>{new Date(n.created_at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    </Link>
                  ) : (
                    <>
                      <strong style={{ fontSize: 13 }}>{notifIcon(n.type)}{n.title}</strong>
                      <span style={{ display: "block", fontSize: 12, color: "#8a6a72", marginTop: 2 }}>{n.body}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
