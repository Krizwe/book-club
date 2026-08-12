"use client";

import { useMemo, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { useLibrary } from "./library-provider";
import { BookCover } from "./ui";
import { getBookStats } from "@/lib/stats";
import { normalize } from "@/lib/utils";

export function AddReadModal({ open, onClose, presetMemberId = "", presetBookId = "" }: { open: boolean; onClose: () => void; presetMemberId?: string; presetBookId?: string }) {
  const { data, addMember, addRead } = useLibrary();
  const presetBook = data.books.find((item) => item.id === presetBookId);
  const [memberId, setMemberId] = useState(presetMemberId);
  const [title, setTitle] = useState(presetBook?.title ?? ""); const [author, setAuthor] = useState(presetBook?.author ?? "");
  const [coverUrl, setCoverUrl] = useState(presetBook?.coverUrl ?? ""); const [rating, setRating] = useState(5); const [finishedAt, setFinishedAt] = useState("");
  const [existingId, setExistingId] = useState(presetBookId); const [addingMember, setAddingMember] = useState(false); const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState(false);

  const similar = useMemo(() => {
    if (existingId || normalize(title).length < 4) return null;
    return getBookStats(data).find((book) => normalize(book.title).includes(normalize(title)) || normalize(title).includes(normalize(book.title))) ?? null;
  }, [data, title, existingId]);

  if (!open) return null;
  const close = () => { if (!busy) { setError(""); setSuccess(false); onClose(); } };

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      if (!memberId || !title.trim() || !author.trim()) throw new Error("Заполните участника, название и автора");
      await addRead({ memberId, title, author, coverUrl, rating, finishedAt, existingBookId: existingId || undefined });
      setSuccess(true); setTimeout(() => { setTitle(""); setAuthor(""); setCoverUrl(""); setExistingId(""); close(); }, 900);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось сохранить книгу"); } finally { setBusy(false); }
  }

  async function createMember() {
    if (!newName.trim()) return setError("Введите имя участника");
    try { const member = await addMember(newName); setMemberId(member.id); setNewName(""); setAddingMember(false); setError(""); } catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось добавить участника"); }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && close()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
      <button className="icon-button modal-close" onClick={close} aria-label="Закрыть"><X /></button>
      {success ? <div className="success"><span><Check /></span><h2>Книга на полке!</h2><p>Прочтение успешно добавлено.</p></div> : <>
        <div className="eyebrow">Новое прочтение</div><h2 id="add-title">Добавить книгу</h2><p className="muted">Всего несколько полей — и готово.</p>
        <form onSubmit={submit} className="form-stack">
          <label>Кто прочитал?<select required value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Выберите участника</option>{data.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
          {addingMember ? <div className="inline-form"><input autoFocus maxLength={80} placeholder="Имя участника" value={newName} onChange={(e) => setNewName(e.target.value)} /><button type="button" className="button button-light" onClick={createMember}>Добавить</button></div> : <button type="button" className="text-button" onClick={() => setAddingMember(true)}><Plus size={16}/> Добавить нового участника</button>}
          <div className="form-grid"><label>Название книги<input required maxLength={200} value={title} onChange={(e) => { setTitle(e.target.value); setExistingId(""); }} placeholder="Например, Мастер и Маргарита" /></label><label>Автор<input required maxLength={160} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Имя автора" /></label></div>
          {similar && <div className="duplicate"><BookCover book={similar} size="small"/><div><small>Кажется, эта книга уже есть</small><strong>{similar.title}</strong><span>{similar.author}</span><button type="button" className="text-button" onClick={() => { setExistingId(similar.id); setTitle(similar.title); setAuthor(similar.author); setCoverUrl(similar.coverUrl ?? ""); }}>Выбрать эту книгу</button></div></div>}
          <label>Ссылка на обложку <span>(необязательно)</span><input type="url" maxLength={500} value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" /></label>
          <div className="form-grid"><fieldset><legend>Оценка</legend><div className="rating-picker">{[1,2,3,4,5].map((star) => <button type="button" key={star} className={star <= rating ? "selected" : ""} onClick={() => setRating(star)} aria-label={`${star} из 5`}>★</button>)}</div></fieldset><label>Когда прочитали? <span>(необязательно)</span><input type="date" max={new Date().toISOString().slice(0,10)} value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} /></label></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-wide" disabled={busy}>{busy ? "Добавляем…" : "Добавить в прочитанное"}</button>
        </form>
      </>}
    </section>
  </div>;
}
