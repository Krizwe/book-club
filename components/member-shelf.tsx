"use client";
import Link from "next/link";
import { useState } from "react";
import { Avatar, BookCover, Stars } from "./ui";
import { AddBookButton } from "./add-buttons";
import { useLibrary } from "./library-provider";
import type { Member } from "@/lib/types";
export function MemberShelf({member}:{member:Member}){
 const {data,me,removeRead}=useLibrary();const [tab,setTab]=useState("finished");const [error,setError]=useState("");const [busy,setBusy]=useState("");
 const own=me?.id===member.id;
 const reads=data.reads.filter(r=>r.memberId===member.id&&(r.status??"finished")===tab).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return <><section className="profile-head"><Avatar member={member} size="lg"/><div><span className="eyebrow">Персональная полка</span><h1>{member.name}</h1>{!!member.favoriteGenres?.length&&<p>Любимые жанры: {member.favoriteGenres.join(", ")}</p>}{!!member.favoriteAuthors?.length&&<p>Любимые авторы: {member.favoriteAuthors.join(", ")}</p>}</div>{own&&<AddBookButton/>}</section><div className="shelf-tabs" role="group" aria-label="Статус книг">{[["finished","Прочитано"],["reading","Читаю"],["planned","Хочу прочитать"]].map(([key,label])=><button type="button" key={key} className={`button ${tab===key?"":"button-light"}`} aria-pressed={tab===key} onClick={()=>setTab(key)}>{label} ({data.reads.filter(r=>r.memberId===member.id&&(r.status??"finished")===key).length})</button>)}</div>{error&&<p className="form-error" role="alert">{error}</p>}<div className="shelf-grid">{reads.map(r=>{const book=data.books.find(b=>b.id===r.bookId);if(!book)return null;return <article className="shelf-entry" key={r.id}><Link href={`/books/${book.id}`}><BookCover book={book} size="small"/><h2>{book.title}</h2><p>{book.author}</p></Link>{tab==="finished"&&<><Stars value={r.rating}/>{r.finishedAt&&<p>{r.finishedAt}</p>}{r.review&&<p>{r.review}</p>}</>}{own&&<div className="button-row"><AddBookButton bookId={book.id} label="Изменить"/><button className="button button-light" disabled={!!busy} onClick={async()=>{if(!window.confirm(`Убрать «${book.title}» с вашей полки?`))return;setBusy(r.id);setError("");try{await removeRead(r.id);}catch(cause){setError(cause instanceof Error?cause.message:"Не удалось удалить");}finally{setBusy("");}}}>{busy===r.id?"Убираем…":"Убрать с полки"}</button></div>}</article>;})}</div>{!reads.length&&<p className="comments-empty">В этом списке пока нет книг.</p>}</>;
}
