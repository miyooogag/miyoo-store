// Ruang chat langsung via /chat/[id] (mis. dari notifikasi "Balasan dari owner").
"use client";
import { use } from "react";
import Header from "@/components/Header";
import ChatRoom from "@/components/ChatRoom";
import Link from "next/link";

export default function ChatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "24px 0 48px" }}>
        <h1 style={{ marginTop: 0 }}>Chat 💬</h1>
        <ChatRoomLoader params={params} />
        <p style={{ fontSize: 13 }}>
          <Link href="/chat">← Semua chat</Link> · <Link href="/">Kembali ke toko</Link>
        </p>
      </main>
    </>
  );
}

function ChatRoomLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ChatRoom conversationId={id} />;
}
