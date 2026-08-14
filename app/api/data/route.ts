import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";
import { commentSchema, deleteSchema, memberSchema, readSchema } from "@/lib/validation";
import { normalize } from "@/lib/utils";
import type { Book, Comment, LibraryData, Member, Read } from "@/lib/types";

const attempts = new Map<string, number[]>();
function allowed(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now(); const recent = (attempts.get(ip) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 8) return false; recent.push(now); attempts.set(ip, recent); return true;
}

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

function validDeletePassword(password: string, expected: string) {
  const suppliedHash = createHash("sha256").update(password).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(suppliedHash, expectedHash);
}

async function loadData(): Promise<LibraryData> {
  const supabase = client(); if (!supabase) throw new Error("DEMO");
  const [{ data: members, error: me }, { data: books, error: be }, { data: reads, error: re }, { data: comments, error: ce }] = await Promise.all([
    supabase.from("members").select("*"), supabase.from("books").select("*"), supabase.from("reads").select("*"), supabase.from("comments").select("*").order("created_at", { ascending: false }),
  ]);
  if (me || be || re || ce) throw me ?? be ?? re ?? ce;
  return {
    members: (members ?? []).map((m): Member => ({ id:m.id,name:m.name,avatarUrl:m.avatar_url,createdAt:m.created_at })),
    books: (books ?? []).map((b): Book => ({ id:b.id,title:b.title,author:b.author,coverUrl:b.cover_url,createdAt:b.created_at })),
    reads: (reads ?? []).map((r): Read => ({ id:r.id,memberId:r.member_id,bookId:r.book_id,rating:r.rating,finishedAt:r.finished_at,createdAt:r.created_at })),
    comments: (comments ?? []).map((c): Comment => ({ id:c.id,memberId:c.member_id,bookId:c.book_id,body:c.body,createdAt:c.created_at })),
  };
}

export async function GET() {
  try { return NextResponse.json(await loadData()); } catch { return NextResponse.json({ error: "Демо-режим" }, { status: 503 }); }
}

export async function POST(request: NextRequest) {
  if (!allowed(request)) return NextResponse.json({ error: "Слишком много запросов. Подождите минуту и попробуйте снова." }, { status: 429 });
  const supabase = client(); if (!supabase) return NextResponse.json({ error: "Демо-режим" }, { status: 503 });
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || !("action" in body)) return NextResponse.json({ error: "Проверьте заполнение формы" }, { status: 400 });
    if (body.action === "member") {
      const parsed = memberSchema.safeParse(body); if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
      const { data, error } = await supabase.from("members").insert({ name:parsed.data.name,avatar_url:parsed.data.avatarUrl||null }).select().single();
      if (error) throw error; return NextResponse.json({ id:data.id,name:data.name,avatarUrl:data.avatar_url,createdAt:data.created_at } satisfies Member);
    }
    if (body.action === "read") {
      const parsed=readSchema.safeParse(body); if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0].message},{status:400}); const input=parsed.data;
      let bookId=input.existingBookId;
      if(!bookId){const titleNormalized=normalize(input.title);const authorNormalized=normalize(input.author);const {data:found}=await supabase.from("books").select("id").eq("title_normalized",titleNormalized).eq("author_normalized",authorNormalized).maybeSingle();bookId=found?.id;
        if(!bookId){const {data:created,error}=await supabase.from("books").insert({title:input.title,author:input.author,cover_url:input.coverUrl||null,title_normalized:titleNormalized,author_normalized:authorNormalized}).select("id").single();if(error)throw error;bookId=created.id;}}
      const {error}=await supabase.from("reads").insert({member_id:input.memberId,book_id:bookId,rating:input.rating,finished_at:input.finishedAt||new Date().toISOString().slice(0,10)});if(error?.code==="23505")return NextResponse.json({error:"Эта книга уже есть на полке выбранного участника"},{status:409});if(error)throw error;
      return NextResponse.json(await loadData());
    }
    if (body.action === "comment") {
      const parsed = commentSchema.safeParse(body); if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
      const { data, error } = await supabase.from("comments").insert({ member_id: parsed.data.memberId, book_id: parsed.data.bookId, body: parsed.data.body }).select().single();
      if (error) throw error;
      return NextResponse.json({ id:data.id,memberId:data.member_id,bookId:data.book_id,body:data.body,createdAt:data.created_at } satisfies Comment);
    }
    return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
  } catch { return NextResponse.json({ error: "Не удалось сохранить данные. Попробуйте ещё раз." }, { status: 500 }); }
}

export async function DELETE(request: NextRequest) {
  if (!allowed(request)) return NextResponse.json({ error: "Слишком много запросов. Подождите минуту и попробуйте снова." }, { status: 429 });
  try {
    const parsed = deleteSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    const expectedPassword = process.env.ADMIN_DELETE_PASSWORD;
    if (!expectedPassword) return NextResponse.json({ error: "Удаление не настроено на сервере" }, { status: 503 });
    if (!validDeletePassword(parsed.data.password, expectedPassword)) return NextResponse.json({ error: "Неверный пароль" }, { status: 401 });
    const supabase = adminClient();
    if (!supabase) {
      if (!client()) return NextResponse.json({ error: "Демо-режим", demo: true }, { status: 503 });
      return NextResponse.json({ error: "Удаление не настроено: отсутствует Supabase Secret key" }, { status: 503 });
    }
    const table = parsed.data.kind === "book" ? "books" : "members";
    const { data, error } = await supabase.from(table).delete().eq("id", parsed.data.id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: parsed.data.kind === "book" ? "Книга не найдена" : "Участник не найден" }, { status: 404 });
    return new NextResponse(null, { status: 204 });
  } catch { return NextResponse.json({ error: "Не удалось удалить запись. Попробуйте ещё раз." }, { status: 500 }); }
}
