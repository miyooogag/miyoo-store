import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import GameHero from "@/components/GameHero";
import {supabase} from "@/lib/supabase";
import type {Product} from "@/lib/types";
export const revalidate = 0;
export default async function Home(){
 const {data}=await supabase.from("products").select("*").eq("is_published",true).order("created_at",{ascending:false});
 const products=(data||[]) as Product[];
 return <><Header/><main><div className="container" style={{paddingTop:24}}><GameHero/></div><section className="container" id="products" style={{padding:"48px 0 80px"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"end",marginBottom:22}}><div><span className="pill">OUR COLLECTION</span><h2 style={{fontSize:30,margin:"9px 0"}}>Produk pilihan untukmu ♡</h2></div><span style={{color:"#987f87",fontSize:13}}>{products.length} produk</span></div>{products.length?<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:18}}>{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="card" style={{padding:36,textAlign:"center"}}><div style={{fontSize:48}}>🧺</div><h3>Etalase masih kosong</h3><p>Produk akan tampil di sini setelah OWNER menerbitkannya.</p></div>}</section></main><footer style={{background:"#fff0f5",padding:28,textAlign:"center",fontSize:13}}>© {new Date().getFullYear()} MIYOO STORE · Little Things, Happy Shopping ♡</footer></>;
}
