import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import OwnerProducts from "./products/OwnerProducts";
import OwnerOrders from "./orders/OwnerOrders";

export default async function OwnerPage() {
  const cookieStore = await cookies();
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll() { return cookieStore.getAll() }, setAll(values: { name: string; value: string; options: CookieOptions }[]) { try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {} } } });
  const { data: { user } } = await client.auth.getUser();
  if (!user || user.email !== process.env.OWNER_EMAIL) redirect("/owner/login");
  return (
    <main className="container" style={{ padding: "35px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div><span className="pill">PRIVATE OWNER AREA</span><h1>Dashboard MIYOO ♡</h1><p>Halo, {user.email}</p></div>
        <form action="/api/owner/logout" method="post"><button className="btn secondary">Logout</button></form>
      </div>
      <OwnerProducts />
      <OwnerOrders />
    </main>
  );
}
