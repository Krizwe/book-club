"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useLibrary } from "@/components/library-provider";

type Props = {
  kind: "book" | "member";
  id: string;
  name: string;
  redirectTo: string;
};

export function DeleteEntityButton({ kind, id, name, redirectTo }: Props) {
  const { deleteBook, deleteMember } = useLibrary();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const isBook = kind === "book";

  function close() {
    setOpen(false); setPassword(""); setError("");
  }

  async function remove() {
    if (busy || !password) return;
    setBusy(true); setError("");
    try {
      await (isBook ? deleteBook(id, password) : deleteMember(id, password));
      router.replace(redirectTo);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось удалить запись");
      setBusy(false);
    }
  }

  return <>
    <button className="button button-danger-light" onClick={() => setOpen(true)}><Trash2 size={17}/>Удалить</button>
    {open && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !busy && close()}>
      <section className="modal modal-small delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <span className="delete-dialog-icon" aria-hidden><Trash2/></span>
        <h2 id="delete-title">Удалить {isBook ? "книгу" : "участника"}?</h2>
        <p><strong>«{name}»</strong> будет удалён{isBook ? "а" : ""} без возможности восстановления.</p>
        <p className="muted">{isBook ? "Вместе с книгой удалятся все оценки и комментарии к ней." : "Оценки и комментарии участника удалятся, но книги останутся в каталоге."}</p>
        <label className="delete-password">Пароль администратора<input autoFocus type="password" autoComplete="current-password" required maxLength={200} value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} onKeyDown={(event) => event.key === "Enter" && remove()} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="button-row"><button className="button button-light" disabled={busy} onClick={close}>Отмена</button><button className="button button-danger" disabled={busy || !password} onClick={remove}>{busy ? "Удаляем…" : "Удалить навсегда"}</button></div>
      </section>
    </div>}
  </>;
}
