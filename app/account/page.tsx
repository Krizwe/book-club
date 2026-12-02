"use client";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLibrary } from "@/components/library-provider";
import { MemberShelf } from "@/components/member-shelf";
import { authClient } from "@/lib/auth-client";
import type { Member } from "@/lib/types";
export default function Account(){
 const {user,ready}=useAuth();const {me,ready:loaded}=useLibrary();const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function login(){
  setError("");if(!authClient){setError("Вход пока не настроен. Обратитесь к организатору клуба.");return;}setBusy(true);
  try {
   const {error}=await authClient.auth.signInWithOAuth({provider:"custom:telegram",options:{redirectTo:`${window.location.origin}/auth/callback`}});
   if(error)throw error;
  } catch {setError("Не удалось открыть вход через Telegram. Попробуйте ещё раз.");setBusy(false);}
 }
 return <div className="page">{!ready||!loaded?<p>Загружаем профиль…</p>:!user?<section className="account-login"><span className="eyebrow">Книжный клуб</span><h1>Ваша личная полка</h1><p>Войдите, чтобы сохранять книги, оценки и отзывы.</p><div className="button-row"><button className="button" disabled={busy} onClick={()=>login()}>Войти через Telegram</button></div></section>:<><div className="account-actions"><button className="text-button" onClick={async()=>{const result=await authClient?.auth.signOut();if(result?.error)setError("Не удалось выйти. Попробуйте ещё раз.");}}>Выйти</button></div>{me?<><MemberShelf member={me}/><ProfileForm key={me.id} member={me}/></>:<p>Профиль ещё не готов. Обновите страницу или обратитесь к организатору клуба.</p>}<details className="legacy-help"><summary>У меня уже была полка в клубе</summary><p>Сообщите организатору имя старого профиля и код своего аккаунта. После подтверждения ваши книги будут перенесены. Не выбирайте чужой профиль.</p><p>Код аккаунта: <code>{user.id}</code></p></details></>}{error&&<p className="form-error" role="alert">{error}</p>}</div>;
}
function ProfileForm({member}:{member:Member}){
 const {saveProfile}=useLibrary();const [name,setName]=useState(member.name);const [avatar,setAvatar]=useState(member.avatarUrl??"");const [genres,setGenres]=useState(member.favoriteGenres?.join(", ")??"");const [authors,setAuthors]=useState(member.favoriteAuthors?.join(", ")??"");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 return <details className="profile-editor"><summary>Изменить профиль</summary><form className="form-stack" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage("");try{const list=(v:string)=>[...new Set(v.split(",").map(x=>x.trim()).filter(Boolean))];await saveProfile({name,avatarUrl:avatar,favoriteGenres:list(genres),favoriteAuthors:list(authors)});setMessage("Профиль сохранён");}catch(cause){setMessage(cause instanceof Error?cause.message:"Не удалось сохранить профиль");}finally{setBusy(false);}}}><label>Имя<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><label>Аватар (ссылка https://)<input type="url" maxLength={500} value={avatar} onChange={e=>setAvatar(e.target.value)}/></label><label>Любимые жанры через запятую<input value={genres} maxLength={1600} onChange={e=>setGenres(e.target.value)}/></label><label>Любимые авторы через запятую<input value={authors} maxLength={3200} onChange={e=>setAuthors(e.target.value)}/></label><p>Имя, аватар, предпочтения и списки книг видны посетителям клуба.</p><button className="button" disabled={busy}>{busy?"Сохраняем…":"Сохранить профиль"}</button>{message&&<p role="status">{message}</p>}</form></details>;
}
