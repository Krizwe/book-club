"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AddReadModal } from "./add-read-modal";
import { useLibrary } from "./library-provider";

export function AddBookButton({ memberId = "", bookId = "", label = "Добавить прочитанную книгу", light = false }: { memberId?: string; bookId?: string; label?: string; light?: boolean }) {
  const [open, setOpen] = useState(false);
  return <><button className={`button ${light ? "button-light" : ""}`} onClick={() => setOpen(true)}><Plus size={18}/>{label}</button><AddReadModal open={open} onClose={() => setOpen(false)} presetMemberId={memberId} presetBookId={bookId}/></>;
}

export function AddMemberButton() {
  const { addMember } = useLibrary(); const [open, setOpen] = useState(false); const [name, setName] = useState(""); const [avatar, setAvatar] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) { event.preventDefault(); setBusy(true); setError(""); try { await addMember(name, avatar); setOpen(false); setName(""); setAvatar(""); } catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось добавить участника"); } finally { setBusy(false); } }
  return <><button className="button" onClick={() => setOpen(true)}><Plus size={18}/>Добавить участника</button>{open && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}><section className="modal modal-small" role="dialog" aria-modal="true"><h2>Новый участник</h2><p className="muted">Никаких аккаунтов — достаточно имени.</p><form className="form-stack" onSubmit={submit}><label>Имя<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label><label>Ссылка на аватар <span>(необязательно)</span><input type="url" maxLength={500} value={avatar} onChange={(e) => setAvatar(e.target.value)} /></label>{error && <p className="form-error">{error}</p>}<div className="button-row"><button type="button" className="button button-light" onClick={() => setOpen(false)}>Отмена</button><button className="button" disabled={busy}>{busy ? "Добавляем…" : "Добавить"}</button></div></form></section></div>}</>;
}
