export type Product = {
 id:string; name:string; slug:string; description:string|null; price:number;
 compare_at_price:number|null; image_url:string|null; category_id:string|null;
 category?:string|null;
 is_published:boolean; is_featured:boolean; stock:number|null; created_at:string;
};
