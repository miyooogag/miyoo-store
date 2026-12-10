// Coin MIYOO STORE — 1 coin = Rp20 (murah, angka tetap bulat).
// Semua harga produk dibagi 20 jadi coin; top-up rupiah ditukar jadi coin.
export const COIN_RATE = 20; // rupiah per 1 coin
export const GIF_EFFECT_COST = 5; // 5 coin per GIF berefek (Rp100)

export function rupiahToCoins(rupiah: number): number {
  return Math.round(rupiah / COIN_RATE);
}

export function coinsToRupiah(coins: number): number {
  return coins * COIN_RATE;
}

export function formatCoins(coins: number): string {
  return `${coins.toLocaleString("id-ID")} 🪙`;
}

export function formatCoinPrice(rupiah: number): string {
  return `${rupiahToCoins(rupiah).toLocaleString("id-ID")} 🪙`;
}
