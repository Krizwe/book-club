"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLibrary } from "./library-provider";
import { normalize } from "@/lib/utils";
export function AddReadModal({open,onClose,presetBookId=""}:{open:boolean;onClose:()=>void;presetMemberId?:string;presetBookId?:string}) {
 const dialog=useRef<HTMLElement>(null);
 useEffect(()=>{
  if(!open)return;
  const previous=document.activeElement as HTMLElement|null;
  dialog.current?.querySelector<HTMLElement>("button, input, a")?.focus();
  const keyboard=(event:KeyboardEvent)=>{
   if(event.key==="Escape"){event.preventDefault();onClose();}
   if(event.key!=="Tab")return;
   const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select, textarea, a[href]')??[]);
   const first=nodes[0],last=nodes[nodes.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  };
  document.addEventListener("keydown",keyboard);
  return ()=>{document.removeEventListener("keydown",keyboard);previous?.focus();};
 },[open,onClose]);
 if(!open)return null;
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section ref={dialog} className="modal" role="dialog" aria-modal="true" aria-labelledby="shelf-title"><button className="icon-button modal-close" onClick={onClose} aria-label="Закрыть"><X/></button><ReadForm key={presetBookId} bookId={presetBookId} close={onClose}/></section></div>;
}
function ReadForm({bookId,close}:{bookId:string;close:()=>void}){
 const {data,me,addRead}=useLibrary();
 const book=data.books.find(b=>b.id===bookId);const entry=data.reads.find(r=>r.bookId===bookId&&r.memberId===me?.id);
 const [existingId,setExistingId]=useState(bookId);const [query,setQuery]=useState("");
 const [title,setTitle]=useState(book?.title??"");const [author,setAuthor]=useState(book?.author??"");const [coverUrl,setCover]=useState(book?.coverUrl??"");
 const [status,setStatus]=useState<"planned"|"reading"|"finished">(entry?.status??"finished");const [rating,setRating]=useState(entry?.rating??0);
 const [finishedAt,setDate]=useState(entry?.finishedAt??"");const [review,setReview]=useState(entry?.review??"");
 const [creating,setCreating]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const matches=data.books.filter(b=>normalize(`${b.title} ${b.author}`).includes(normalize(query))).slice(0,8);
 if(!me)return <><h2 id="shelf-title">Ваша личная полка</h2><p>Войдите через Telegram, чтобы добавлять книги.</p><Link className="button" href="/account" onClick={close}>Войти</Link></>;
 async function submit(e:React.FormEvent){e.preventDefault();setError("");setBusy(true);try{await addRead({memberId:me!.id,title,author,coverUrl,existingBookId:existingId||undefined,status,rating,finishedAt,review});close();}catch(cause){setError(cause instanceof Error?cause.message:"Не удалось сохранить");}finally{setBusy(false);}}
 return <><h2 id="shelf-title">{entry?"Изменить запись":"Добавить на мою полку"}</h2><p>Полка: {me.name}</p><form className="form-stack" onSubmit={submit}>
 {!existingId && <><label>Найти в каталоге<input autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название или автор"/></label><div className="book-search-results">{matches.map(b=><button type="button" key={b.id} className="search-result" onClick={()=>{setExistingId(b.id);setTitle(b.title);setAuthor(b.author);setCover(b.coverUrl??"");const own=data.reads.find(r=>r.memberId===me.id&&r.bookId===b.id);setStatus(own?.status??"finished");setRating(own?.rating??0);setDate(own?.finishedAt??"");setReview(own?.review??"");}}>{b.title}<small>{b.author}</small></button>)}</div><button className="text-button" type="button" onClick={()=>{setCreating(true);setTitle(query);}}>Не нашли книгу? Добавить новую</button></>}
 {existingId?<div><strong>{title}</strong><p>{author}</p><button type="button" className="text-button" onClick={()=>{setExistingId("");setCreating(false);}}>Выбрать другую книгу</button></div>:creating&&<><label>Название<input required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Автор<input required maxLength={160} value={author} onChange={e=>setAuthor(e.target.value)}/></label><label>Обложка (ссылка https://)<input type="url" maxLength={500} value={coverUrl} onChange={e=>setCover(e.target.value)}/></label></>}
 {(existingId||creating)&&<><label>Статус<select value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="planned">Хочу прочитать</option><option value="reading">Читаю</option><option value="finished">Прочитано</option></select></label>{status==="finished"&&<><label>Оценка<select value={rating} onChange={e=>setRating(Number(e.target.value))}><option value={0}>Без оценки</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} из 5</option>)}</select></label><label>Дата прочтения (необязательно)<input type="date" max={new Date().toISOString().slice(0,10)} value={finishedAt} onChange={e=>setDate(e.target.value)}/></label><label>Короткий отзыв<textarea maxLength={1000} rows={3} value={review} onChange={e=>setReview(e.target.value)}/></label></>}{error&&<p role="alert" className="form-error">{error}</p>}<button className="button" disabled={busy}>{busy?"Сохраняем…":"Сохранить на полке"}</button></>}
 </form></>;
}
