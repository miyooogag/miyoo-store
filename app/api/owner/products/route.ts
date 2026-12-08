import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient, type CookieOptions} from "@supabase/ssr";
import {adminSupabase} from "@/lib/supabase";
import {z} from "zod";
async function authorizedOwner(){
const store=await cookies();
const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
cookies:{getAll(){return store.getAll()},setAll(values: { name: string; value: string; options: CookieOptions }[]){try{values.forEach(({name,value,options})=>store.set(name,value,options))}catch{}}}
});
const {data:{user}}=await auth.auth.getUser();
return !!user && user.email===process.env.OWNER_EMAIL;
}
export async function GET(){
if(!await authorizedOwner())return NextResponse.json({error:"Unauthorized"},{status:401});
const {data,error}=await adminSupabase().from("products").select("id,name,slug,price,is_published").order("created_at",{ascending:false});
if(error)return NextResponse.json({error:error.message},{status:500});
return NextResponse.json({products:data});
}
const productSchema=z.object({name:z.string().min(2),slug:z.string().regex(/^[a-z0-9-]+$/),price:z.number().int().nonnegative(),description:z.string().optional(),image_url:z.string().url().optional()});
export async function POST(req:Request){
if(!await authorizedOwner())return NextResponse.json({error:"Unauthorized"},{status:401});
const parsed=productSchema.safeParse(await req.json());
if(!parsed.success)return NextResponse.json({error:"Data produk tidak valid."},{status:400});
const {data,error}=await adminSupabase().from("products").insert({...parsed.data,is_published:false}).select("id").single();
if(error)return NextResponse.json({error:error.message},{status:400});
return NextResponse.json({id:data.id},{status:201});
}
export async function PATCH(req:Request){
if(!await authorizedOwner())return NextResponse.json({error:"Unauthorized"},{status:401});
const body=await req.json();
if(typeof body.id!=="string"||typeof body.is_published!=="boolean")return NextResponse.json({error:"Data tidak valid."},{status:400});
const {error}=await adminSupabase().from("products").update({is_published:body.is_published}).eq("id",body.id);
if(error)return NextResponse.json({error:error.message},{status:400});
return NextResponse.json({ok:true});
}
