"use client";

import { useState } from "react";
import { Check, UserRound } from "lucide-react";
import { AccountDialog } from "./account-dialog";
import type { Member } from "@/lib/types";

export type ProfileDraft = { name: string; avatarUrl: string; favoriteGenres: string[]; favoriteAuthors: string[] };

export function ProfileEditor({ member, onSave, onClose }: {
  member: Member; onSave: (draft: ProfileDraft) => Promise<void>; onClose: () => void;
}) {
  const [name, setName] = useState(member.name);
  const [avatar, setAvatar] = useState(member.avatarUrl ?? "");
  const [genres, setGenres] = useState(member.favoriteGenres?.join(", ") ?? "");
  const [authors, setAuthors] = useState(member.favoriteAuthors?.join(", ") ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    const list = (value: string) => [...new Set(value.split(",").map(item => item.trim()).filter(Boolean))];
    try { await onSave({ name, avatarUrl: avatar, favoriteGenres: list(genres), favoriteAuthors: list(authors) }); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось сохранить профиль. Попробуйте ещё раз."); }
    finally { setBusy(false); }
  }
  return <AccountDialog title="Немного о вас" description="Имя, любимые истории и всё, что делает вашу полку личной." onClose={onClose} busy={busy}>
    <form className="account-profile-form" onSubmit={submit}>
      <div className="profile-form-section"><span className="profile-form-icon"><UserRound size={20} /></span><div><h3>Как к вам обращаться</h3><p>Это имя увидят другие участники клуба.</p></div></div>
      <label>Имя<input data-initial-focus required maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Ваше имя" /></label>
      <label>Ссылка на фотографию <span>необязательно</span><input type="url" maxLength={500} value={avatar} onChange={event => setAvatar(event.target.value)} placeholder="https://…" /></label>
      <div className="profile-form-divider" />
      <div className="profile-form-section"><span className="profile-form-icon"><Check size={20} /></span><div><h3>Ваш книжный вкус</h3><p>Пара штрихов к портрету читателя.</p></div></div>
      <label>Любимые жанры<input value={genres} maxLength={1600} onChange={event => setGenres(event.target.value)} placeholder="Фантастика, современная проза, детективы" /><small>Перечислите через запятую, до 20 жанров.</small></label>
      <label>Любимые авторы<input value={authors} maxLength={3200} onChange={event => setAuthors(event.target.value)} placeholder="Например, Михаил Булгаков, Дэниел Киз" /><small>Можно оставить пустым и заполнить позже.</small></label>
      <p className="profile-form-privacy">Профиль и ваши списки книг доступны посетителям клуба.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="account-dialog-footer"><button type="button" className="button button-light" disabled={busy} onClick={onClose}>Отмена</button><button className="button" disabled={busy}>{busy ? "Сохраняем…" : "Сохранить изменения"}</button></div>
    </form>
  </AccountDialog>;
}
