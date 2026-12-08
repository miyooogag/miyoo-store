import type { Metadata } from "next";
import "./globals.css";
import "./game-ui.css";
import WhatsAppButton from "@/components/WhatsAppButton";
import LoadingScreen from "@/components/LoadingScreen";
import BottomNav from "@/components/BottomNav";
export const metadata: Metadata = { title: "MIYOO STORE — Little Things, Happy Shopping ♡", description: "Your little happy place for digital goodies." };
export default function RootLayout({children}:{children: React.ReactNode}) {
return <html lang="id"><body><LoadingScreen />{children}<WhatsAppButton/><BottomNav/><script>{`window.addEventListener("load",function(){document.querySelectorAll(".btn").forEach(function(b){b.addEventListener("click",function(){try{var C=window.AudioContext||window.webkitAudioContext;var ctx=new C();var o=ctx.createOscillator();var g=ctx.createGain();o.type="sine";o.frequency.setValueAtTime(600,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(300,ctx.currentTime+0.08);g.gain.setValueAtTime(0.15,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.08);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.08);}catch(e){}});});`}</script></body></html>;
}
