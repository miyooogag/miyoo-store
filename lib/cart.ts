// Keranjang belanja pembeli — disimpan di localStorage per perangkat dan
// dikosongkan setelah checkout berhasil. Pesanan tersimpan di akun (Supabase).
export type CartItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image_url: string | null;
  qty: number;
};
const KEY = "miyoo-cart";
const EVENT = "miyoo-cart-changed";
// Event + flag untuk animasi maskot: dipicu saat tambah keranjang
// (event) dan checkout sukses (flag sessionStorage, karena halaman
// checkout tidak menampilkan maskot — dirayakan saat kembali ke beranda).
export const MASCOT_CELEBRATE_EVENT = "miyoo-mascot-celebrate";
export const MASCOT_CELEBRATE_FLAG = "miyoo-mascot-celebrate";
export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function save(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}
export function cartCount(): number {
  return readCart().reduce((sum, item) => sum + item.qty, 0);
}
export function cartTotal(): number {
  return readCart().reduce((sum, item) => sum + item.price * item.qty, 0);
}
export function addToCart(item: Omit<CartItem, "qty">, qty = 1) {
  const items = readCart();
  const found = items.find((i) => i.id === item.id);
  if (found) found.qty += qty;
  else items.push({ ...item, qty });
  save(items);
  // Beri tahu maskot supaya lompat senang + burst hati.
  window.dispatchEvent(new Event(MASCOT_CELEBRATE_EVENT));
}
export function setCartQty(id: string, qty: number) {
  let items = readCart();
  if (qty <= 0) items = items.filter((i) => i.id !== id);
  else items = items.map((i) => (i.id === id ? { ...i, qty } : i));
  save(items);
}
export function removeFromCart(id: string) {
  save(readCart().filter((i) => i.id !== id));
}
export function clearCart() {
  save([]);
}
export const CART_EVENT = EVENT;
