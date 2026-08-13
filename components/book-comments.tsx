"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Avatar } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { formatDate, plural } from "@/lib/utils";

export function BookComments({ bookId }: { bookId: string }) {
  const { data, addComment } = useLibrary();
  const [memberId, setMemberId] = useState(data.members[0]?.id ?? "");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const comments = data.comments.filter((comment) => comment.bookId === bookId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selectedMemberId = data.members.some((member) => member.id === memberId) ? memberId : data.members[0]?.id ?? "";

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
    {data.members.length > 0 ? <form className="comment-form" onSubmit={submit}>
      <label>От чьего имени<select value={selectedMemberId} onChange={(event) => setMemberId(event.target.value)} required>{data.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
      <label>Ваш комментарий<textarea value={body} onChange={(event) => setBody(event.target.value)} required maxLength={1000} rows={4} placeholder="Поделитесь впечатлением о книге" /></label>
      <div className="comment-form-footer"><span>{body.length}/1000</span><button className="button" disabled={busy}>{busy ? "Отправляем…" : "Оставить комментарий"}</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form> : <p className="comments-empty">Сначала добавьте участника клуба, чтобы оставить комментарий.</p>}
    {comments.length > 0 ? <div className="comment-list">{comments.map((comment) => { const member = data.members.find((item) => item.id === comment.memberId); return <article key={comment.id} className="comment-card"><div className="comment-author">{member && <Avatar member={member}/>}<div>{member ? <Link href={`/members/${member.id}`}>{member.name}</Link> : <strong>Участник клуба</strong>}<time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time></div></div><p>{comment.body}</p></article>; })}</div> : <div className="comments-empty"><MessageCircle aria-hidden/><p>Комментариев пока нет. Начните обсуждение этой книги.</p></div>}
  </section>;
}
