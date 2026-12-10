// Maskot pria MIYOO STORE: potret sebatas bahu, 9 ekspresi.
// Di-tap/di-klik -> ekspresi berganti acak + bubble chat berisi kata-kata
// + sound klik (public/sounds/click.mp3) bunyi SEKALI per tap, tidak loop.
// Ada tombol mute kecil (disimpan di localStorage).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const EKSPRESI = [
  { src: "/maskot-pria/ekspresi-1.png", alt: "Maskot tersenyum lebar" },
  { src: "/maskot-pria/ekspresi-2.png", alt: "Maskot sedang berpikir" },
  { src: "/maskot-pria/ekspresi-3.png", alt: "Maskot berwajah serius" },
  { src: "/maskot-pria/ekspresi-4.png", alt: "Maskot mengedipkan mata" },
  { src: "/maskot-pria/ekspresi-5.png", alt: "Maskot melirik ke samping" },
  { src: "/maskot-pria/ekspresi-6.png", alt: "Maskot memberi tanda peace" },
  { src: "/maskot-pria/ekspresi-7.png", alt: "Maskot tertawa" },
  { src: "/maskot-pria/ekspresi-8.png", alt: "Maskot kaget" },
  { src: "/maskot-pria/ekspresi-9.png", alt: "Maskot heboh dengan dua tangan" },
];

const KATA_KATA = [
  "Halo! Selamat datang di MIYOO STORE ♡",
  "Lagi cari apa hari ini?",
  "Katalognya dicek dulu yuk, siapa tahu ada yang kamu suka!",
  "Pesan gampang — buat pesanan terus kirim ke WhatsApp owner ya!",
  "Ada yang ditanyain? Chat owner langsung aja ya.",
  "Produk digital di sini dikirim manual setelah pembayaran terverifikasi.",
  "Jangan lupa login biar pesananmu tersimpan!",
  "Hehe, ketemu lagi! Lagi cari produk apa?",
  "Toko buka terus — pembayaran diproses manual sama owner.",
  "Tap aku lagi dong, aku punya banyak ekspresi!",
  "Disney+ lagi ada nih, yang 10 user sama yang private!",
  "CapCut Pro, Meitu, sama Wink juga ada loh di katalog!",
  "Lagi ada giveaway! Canva Invite sama Alight Motion Pro, ikut yuk!",
  "Udah baca panduan akun premium di bawah? Biar nggak salah pilih!",
  "Kalau udah belanja, tulis testimoni ya biar toko makin terpercaya ♡",
  "Akun sharing itu patungan bareng orang lain, makanya lebih murah!",
  "Akun private itu cuma buat kamu sendiri, loginnya pakai email sendiri.",
  "Garansi berlaku kalau kirim review + screenshot login ya!",
  "Mau Canva Invite 1 bulan? Cuma Rp1.000 aja!",
  "Aku suka banget kelinci, kamu juga?",
  "Jangan ragu tanya-tanya dulu, ownernya ramah kok!",
  "Pesananmu langsung masuk ke WA owner, jadi prosesnya cepat!",
  "Cek giveaway di beranda, siapa tahu kamu yang menang!",
  "Tap tap tap! Ekspresiku masih banyak, coba terus!",
  "Belanja di MIYOO STORE itu gampang, aman, dan manual — owner yang urus langsung!",
  "Lagi cari akun premium? Di sini lengkap, dari Disney sampai CapCut!",
  "Wink VIP 7 hari juga ada, buat yang suka edit video!",
  "Meitu premium? Ada! Sharing sama private, tinggal pilih!",
  "Kalau bingung pilih produk, chat owner aja, dibantuin kok!",
  "Harga di sini ramah kantong, mulai dari Rp1.000 aja!",
  "Testimoni pembeli bisa dibaca di halaman testimoni, cek ya!",
  "Jangan lupa cek katalog tiap hari, produk baru bisa nambah kapan aja!",
];

export default function MascotPria() {
  const [idx, setIdx] = useState(0);
  const [kata, setKata] = useState(KATA_KATA[0]);
  const [typed, setTyped] = useState("");
  const [popTick, setPopTick] = useState(0);
  const [muted, setMuted] = useState(false);
  const kataIdx = useRef(0);
  const rotateTimer = useRef<number | null>(null);
  const typeTimer = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(false);

  // Pilih kata berikutnya (acak, tidak mengulang kata yang sama dua kali berturut-turut).
  const pickNextPhrase = useCallback(() => {
    let next = kataIdx.current;
    while (next === kataIdx.current) next = Math.floor(Math.random() * KATA_KATA.length);
    kataIdx.current = next;
    setKata(KATA_KATA[next]);
  }, []);

  // Teks bubble ganti otomatis tiap 5 detik.
  const startAutoRotate = useCallback(() => {
    if (rotateTimer.current) window.clearInterval(rotateTimer.current);
    rotateTimer.current = window.setInterval(pickNextPhrase, 5000);
  }, [pickNextPhrase]);

  useEffect(() => {
    try {
      const m = window.localStorage.getItem("miyoo-mascot-muted") === "1";
      setMuted(m);
      mutedRef.current = m;
    } catch {}
    startAutoRotate();
    return () => {
      if (rotateTimer.current) window.clearInterval(rotateTimer.current);
      if (typeTimer.current) window.clearInterval(typeTimer.current);
    };
  }, [startAutoRotate]);

  // Efek ketik: kata baru muncul huruf per huruf, lalu bubble nge-pop.
  useEffect(() => {
    setTyped("");
    if (typeTimer.current) window.clearInterval(typeTimer.current);
    let i = 0;
    typeTimer.current = window.setInterval(() => {
      i += 1;
      setTyped(kata.slice(0, i));
      if (i >= kata.length) {
        if (typeTimer.current) window.clearInterval(typeTimer.current);
        setPopTick((t) => t + 1);
      }
    }, 30);
    return () => {
      if (typeTimer.current) window.clearInterval(typeTimer.current);
    };
  }, [kata]);

  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      window.localStorage.setItem("miyoo-mascot-muted", next ? "1" : "0");
    } catch {}
  };

  const playClick = () => {
    if (mutedRef.current) return;
    try {
      if (!audioRef.current) audioRef.current = new Audio("/sounds/click.mp3");
      const a = audioRef.current;
      a.currentTime = 0; // di-tap lagi saat masih bunyi: mulai dari awal
      void a.play().catch(() => {});
    } catch {}
  };

  const onTap = () => {
    playClick();
    let next = idx;
    while (next === idx) next = Math.floor(Math.random() * EKSPRESI.length);
    setIdx(next);
    pickNextPhrase();
    startAutoRotate(); // hitung 5 detik dari tap terakhir
  };

  const e = EKSPRESI[idx];
  const typing = typed.length < kata.length;
  return (
    <div className="mascot-pria-stage">
      {/* Bubble selalu tampil: teks mengetik huruf per huruf, lalu nge-pop saat selesai. */}
      <div key={popTick} className="mascot-pria-bubble">
        {typed}
        {typing ? <span className="mascot-pria-caret" aria-hidden /> : null}
      </div>
      <button
        type="button"
        className="mascot-pria-btn"
        onClick={onTap}
        aria-label="Maskot toko — ketuk untuk mengganti ekspresi"
        title="Ketuk aku!"
      >
        <img
          key={e.src}
          src={e.src}
          alt={e.alt}
          className="mascot-pria-img"
          draggable={false}
        />
      </button>
      <p className="mascot-pria-hint" aria-hidden>
        👆 ketuk aku!
      </p>
      <button
        type="button"
        className="mascot-pria-mute"
        onClick={toggleMute}
        aria-label={muted ? "Nyalakan suara maskot" : "Bisukan suara maskot"}
        title={muted ? "Nyalakan suara" : "Bisukan suara"}
      >
        {muted ? "🔇" : "🔊"}
      </button>
    </div>
  );
}
