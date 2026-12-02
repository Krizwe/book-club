"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function AccountDialog({ title, description, children, onClose, busy = false }: {
  title: string; description?: string; children: ReactNode; onClose: () => void; busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} className="account-dialog" aria-labelledby="account-dialog-title"
    onCancel={event => { if (busy) event.preventDefault(); else onClose(); }}
    onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div className="account-dialog-content">
      <button type="button" className="account-dialog-close" onClick={onClose} disabled={busy} aria-label="Закрыть окно"><X size={20} /></button>
      <span className="eyebrow">Личное пространство</span><h2 id="account-dialog-title">{title}</h2>
      {description && <p className="account-dialog-description">{description}</p>}
      {children}
    </div>
  </dialog>;
}
