// Tipe chat (dipakai OwnerInbox). Disalin dari ChatRoom toko — web owner
// tidak memakai komponen ChatRoom pembeli (dan tidak memakai lib/site pixel).
export type ChatMessage = { id: string; conversation_id: string; sender_role: "buyer" | "owner"; body: string | null; image_url: string | null; created_at: string };
export type Conversation = { id: string; buyer_id: string | null; guest_id: string | null; buyer_name: string | null; buyer_avatar?: string | null; order_code: string | null; created_at: string; updated_at: string };
