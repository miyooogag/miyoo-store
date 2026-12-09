// Beranda web owner langsung mengarah ke dashboard.
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/owner");
}
