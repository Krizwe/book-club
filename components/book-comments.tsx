"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Avatar } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { formatDate, plural } from "@/lib/utils";

export function BookComments({ bookId }: { bookId: string }) {
  const { data, addComment, me, editComment, removeComment } = useLibrary();

  const [editing,setEditing] = useState("");
  const [draft,setDraft] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const comments = data.comments.filter((comment) => comment.bookId === bookId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selectedMemberId = me?.id ?? "";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      await addComment({ memberId: selectedMemberId, bookId, body });
      setBody("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось добавить комментарий");
    } finally { setBusy(false); }
  }

  return <section className="comments-block" aria-labelledby="comments-heading">
    <div className="section-heading"><div><span>Обсуждение</span><h2 id="comments-heading">Комментарии</h2></div><p>{plural(comments.length, ["комментарий", "комментария", "комментариев"])}</p></div>
    {me ? <form className="comment-form" onSubmit={submit}>
      <p>Вы пишете как {me.name}</p>
      <label>Ваш комментарий<textarea value={body} onChange={(event) => setBody(event.target.value)} required maxLength={1000} rows={4} placeholder="Поделитесь впечатлением о книге" /></label>
      <div className="comment-form-footer"><span>{body.length}/1000</span><button className="button" disabled={busy}>{busy ? "Отправляем…" : "Оставить комментарий"}</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form> : <p className="comments-empty">Войдите через Telegram, чтобы оставить комментарий.</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
    {comments.length > 0 ? <div className="comment-list">{comments.map((comment) => { const member = data.members.find((item) => item.id === comment.memberId); return <article key={comment.id} className="comment-card"><div className="comment-author">{member && <Avatar member={member}/>}<div>{member ? <Link href={`/members/${member.id}`}>{member.name}</Link> : <strong>Участник клуба</strong>}<time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time></div></div>{editing===comment.id?<form className="form-stack" onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await editComment(comment.id,draft);setEditing("");}catch(cause){setError(cause instanceof Error?cause.message:"Не удалось сохранить");}finally{setBusy(false);}}}><label>Комментарий<textarea required maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)}/></label><button className="button" disabled={busy}>Сохранить</button><button className="text-button" type="button" onClick={()=>setEditing("")}>Отмена</button></form>:<p>{comment.body}</p>}{me?.id===comment.memberId&&editing!==comment.id&&<div className="button-row"><button className="text-button" onClick={()=>{setEditing(comment.id);setDraft(comment.body);}}>Изменить</button><button className="text-button" disabled={busy} onClick={async()=>{if(!window.confirm("Удалить ваш комментарий?"))return;setBusy(true);setError("");try{await removeComment(comment.id);}catch(cause){setError(cause instanceof Error?cause.message:"Не удалось удалить");}finally{setBusy(false);}}}>Удалить</button></div>}</article>; })}</div> : <div className="comments-empty"><MessageCircle aria-hidden/><p>Комментариев пока нет. Начните обсуждение этой книги.</p></div>}
  </section>;
}
