import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { commentSchema, profileSchema, readSchema } from "@/lib/validation";
import { normalize } from "@/lib/utils";
import type { LibraryData, Member } from "@/lib/types";
const memberColumns = "id,name,avatar_url,favorite_genres,favorite_authors,created_at";
function client(token?:string) {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 return url && key ? createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:token?{headers:{Authorization:`Bearer ${token}`}}:undefined}) : null;
}
function mapMember(m:Record<string,unknown>):Member {return {id:String(m.id),name:String(m.name),avatarUrl:m.avatar_url as string|null,createdAt:String(m.created_at),favoriteGenres:m.favorite_genres as string[],favoriteAuthors:m.favorite_authors as string[]};}
async function currentMember(db:SupabaseClient,request:NextRequest) {
 const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!token)return null;
 const {data,error}=await db.auth.getUser(token);if(error||!data.user)return null;
 const result=await db.from("members").select(memberColumns).eq("owner_user_id",data.user.id).single();
 return result.data ? mapMember(result.data) : null;
}
export async function GET(request:NextRequest) {
 const db=client(request.headers.get("authorization")?.replace(/^Bearer /,""));
 if(!db)return NextResponse.json({demo:true,error:"Демо-режим: доступен только просмотр"},{status:503});
 try {
 const results=await Promise.all([db.from("members").select(memberColumns),db.from("books").select("*"),db.from("reads").select("*"),db.from("comments").select("*").order("created_at",{ascending:false})]);
 if(results.some(r=>r.error))throw new Error("load");
 const [members,books,reads,comments]=results.map(r=>r.data ?? []);
 const data:LibraryData={members:members.map(mapMember),books:books.map(b=>({id:b.id,title:b.title,author:b.author,coverUrl:b.cover_url,createdAt:b.created_at})),reads:reads.map(r=>({id:r.id,memberId:r.member_id,bookId:r.book_id,rating:r.rating??0,finishedAt:r.finished_at??"",status:r.status,review:r.review,createdAt:r.created_at})),comments:comments.map(c=>({id:c.id,memberId:c.member_id,bookId:c.book_id,body:c.body,createdAt:c.created_at}))};
 return NextResponse.json({...data,me:await currentMember(db,request)},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"Не удалось загрузить данные"},{status:503});}
}
const attempts=new Map<string,number[]>();
export async function POST(request:NextRequest) {
 const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!token)return NextResponse.json({error:"Войдите, чтобы изменить полку"},{status:401});
 const db=client(token);if(!db)return NextResponse.json({error:"Сохранение недоступно в демо-режиме"},{status:503});
 const me=await currentMember(db,request);if(!me)return NextResponse.json({error:"Войдите заново или обратитесь к организатору для настройки профиля"},{status:401});
 const now=Date.now();const recent=(attempts.get(me.id)??[]).filter(t=>now-t<60000);
 if(recent.length>=30)return NextResponse.json({error:"Слишком много запросов. Подождите минуту."},{status:429});
 if(attempts.size>1000)for(const [id,times] of attempts)if(!times.some(t=>now-t<60000))attempts.delete(id);
 attempts.set(me.id,[...recent,now]);
 try {
 const body=z.record(z.string(),z.unknown()).parse(await request.json());
 if(body.memberId && body.memberId!==me.id)return NextResponse.json({error:"Можно менять только свою полку"},{status:403});
 if(body.action==="profile"){
  const input=profileSchema.parse(body);
  const {error}=await db.from("members").update({name:input.name,avatar_url:input.avatarUrl||null,favorite_genres:input.favoriteGenres,favorite_authors:input.favoriteAuthors}).eq("id",me.id);if(error)throw error;
 }else if(body.action==="read"){
  const input=readSchema.parse(body);let bookId=input.existingBookId;
  if(!bookId){
   const title_normalized=normalize(input.title),author_normalized=normalize(input.author);
   const find=()=>db.from("books").select("id").eq("title_normalized",title_normalized).eq("author_normalized",author_normalized).maybeSingle();
   const found=await find();if(found.error)throw found.error;bookId=found.data?.id;
   if(!bookId){const created=await db.from("books").insert({title:input.title,author:input.author,cover_url:input.coverUrl||null,title_normalized,author_normalized}).select("id").single();
    if(created.error?.code==="23505"){const raced=await find();if(raced.error)throw raced.error;bookId=raced.data?.id;}else if(created.error)throw created.error;else bookId=created.data.id;
   }
  }
  if(!bookId)throw new Error("book");
  const finished=input.status==="finished";
  const {error}=await db.from("reads").upsert({member_id:me.id,book_id:bookId,status:input.status,rating:finished?(input.rating||null):null,finished_at:finished?(input.finishedAt||null):null,review:finished?input.review:"",updated_at:new Date().toISOString()},{onConflict:"member_id,book_id"});if(error)throw error;
 }else if(body.action==="removeRead"){
  const id=z.string().uuid().parse(body.id);const {data,error}=await db.from("reads").delete().eq("id",id).eq("member_id",me.id).select("id");if(error)throw error;
  if(!data?.length)return NextResponse.json({error:"Запись не найдена на вашей полке"},{status:404});
 }else if(body.action==="editComment"||body.action==="removeComment"){
  const id=z.string().uuid().parse(body.id);
  const query=body.action==="removeComment"?db.from("comments").delete():db.from("comments").update({body:commentSchema.shape.body.parse(body.body)});
  const {data,error}=await query.eq("id",id).eq("member_id",me.id).select("id");if(error)throw error;
  if(!data?.length)return NextResponse.json({error:"Комментарий не найден в вашем профиле"},{status:404});
 }else if(body.action==="comment"){
  const input=commentSchema.parse(body);const {error}=await db.from("comments").insert({member_id:me.id,book_id:input.bookId,body:input.body});if(error)throw error;
 }else return NextResponse.json({error:"Неизвестное действие"},{status:400});
 return NextResponse.json({ok:true});
 }catch(error){return NextResponse.json({error:error instanceof z.ZodError?error.issues[0].message:"Не удалось сохранить изменения. Попробуйте ещё раз."},{status:error instanceof z.ZodError?400:500});}
}
