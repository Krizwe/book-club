"use client";
import { useState } from "react";
import { ArrowUpRight, BookOpen, Check, Copy, HelpCircle, LogOut, Pencil, Send } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useLibrary } from "@/components/library-provider";
import { MemberShelf } from "@/components/member-shelf";
import { ProfileEditor } from "@/components/profile-editor";
import { AccountDialog } from "@/components/account-dialog";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";

export default function Account() {
  const { user, ready } = useAuth();
  const { me, ready: loaded, saveProfile } = useLibrary();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<"profile" | "legacy" | null>(null);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  async function login() {
    setError("");
    if (!authClient) { setError("Вход пока не настроен. Обратитесь к организатору клуба."); return; }
    setBusy(true);
    try {
      const { error } = await authClient.auth.signInWithOAuth({ provider: "custom:telegram", options: { redirectTo: window.location.origin + "/auth/callback" } });
      if (error) throw error;
    } catch { setError("Не удалось открыть вход через Telegram. Попробуйте ещё раз."); setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError("");
    try { const result = await authClient?.auth.signOut(); if (result?.error) throw result.error; }
    catch { setError("Не удалось выйти. Попробуйте ещё раз."); }
    finally { setBusy(false); }
  }
  return <div className="page account-page">
    {!ready || !loaded ? <div className="shelf-loading" role="status"><span className="eyebrow">Личное пространство</span><div className="skeleton shelf-loading-title" /><div className="shelf-loading-body"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div><span className="sr-only">Загружаем вашу полку…</span></div>
      : !user ? <section className="account-welcome">
        <div className="account-welcome-copy"><span className="eyebrow">Ваша следующая глава</span><h1>У каждой истории<br />есть своя полка<span className="heading-dot">.</span></h1><p>Собирайте прочитанное, отмечайте любимое и оставляйте место для новых книжных открытий.</p><button className="button" disabled={busy} onClick={() => void login()}><Send size={18} />{busy ? "Открываем Telegram…" : "Войти через Telegram"}</button><span className="account-login-note">Без отдельного пароля. С вашим Telegram.</span><Link className="shelf-catalog-link" href="/catalog">А пока — заглянуть в библиотеку<ArrowUpRight size={17} /></Link></div>
        <div className="account-welcome-art" aria-hidden="true"><div className="welcome-book welcome-book-back"><span>Ещё одна<br />история</span></div><div className="welcome-book welcome-book-front"><BookOpen size={30} strokeWidth={1} /><span>Место<br />для ваших<br /><em>историй</em></span><small>Книжная полка клуба</small></div><span className="welcome-art-note">Читаем. Чувствуем. Делимся.</span></div>
      </section>
      : me ? <>
        {notice && <p className="account-notice" role="status"><Check size={16} />{notice}</p>}
        <MemberShelf member={me} profileActions={<>
          <button type="button" className="shelf-profile-edit" onClick={() => setPanel("profile")}><Pencil size={15} />Изменить профиль</button>
          <button type="button" className="shelf-profile-link" onClick={() => { setPanel("legacy"); setCopied(false); }}><HelpCircle size={15} />Помощь с полкой</button>
          <button type="button" className="shelf-profile-link" disabled={busy} onClick={() => void logout()}><LogOut size={15} />{busy ? "Выходим…" : "Выйти из аккаунта"}</button>
        </>} />
        {panel === "profile" && <ProfileEditor member={me} onClose={() => setPanel(null)} onSave={async draft => { await saveProfile(draft); setNotice("Профиль обновлён"); }} />}
        {panel === "legacy" && <AccountDialog title="Ваша прежняя полка" description="Если вы участвовали в клубе до появления входа через Telegram, ваши книги уже ждут вас." onClose={() => setPanel(null)}>
          <div className="legacy-dialog-copy"><p>Передайте организатору ссылку на старый профиль и код аккаунта ниже. После подтверждения полки будут объединены с сохранением книг и оценок.</p><label>Код вашего аккаунта<div className="account-code"><code>{user.id}</code><button type="button" aria-label="Скопировать код аккаунта" onClick={async () => { try { await navigator.clipboard.writeText(user.id); setCopied(true); } catch { setError("Не удалось скопировать код. Выделите его и скопируйте вручную."); } }}>{copied ? <Check size={18} /> : <Copy size={18} />}</button></div></label>{copied && <p role="status" className="account-copy-status">Код скопирован</p>}<p className="profile-form-privacy">Это идентификатор аккаунта. Пароли и коды входа Telegram передавать не нужно.</p><Link href="/members" className="shelf-catalog-link">Найти прежний профиль<ArrowUpRight size={17} /></Link></div>
        </AccountDialog>}
      </> : <section className="shelf-empty"><BookOpen size={30} /><h1>Полка скоро появится</h1><p>Обновите страницу. Если профиль не появился, обратитесь к организатору клуба.</p></section>}
    {error && <p className="form-error account-error" role="alert">{error}</p>}
  </div>;
}
