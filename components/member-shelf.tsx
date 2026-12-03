"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownWideNarrow, ArrowUpRight, BookOpen, Bookmark, MoreHorizontal, Pencil, Search, Star, Trash2, X } from "lucide-react";
import { Avatar, BookCover, Stars } from "./ui";
import { AddBookButton } from "./add-buttons";
import { AddReadModal } from "./add-read-modal";
import { useLibrary } from "./library-provider";
import { ReadingOverlaps } from "./reading-overlaps";
import { getFavoriteAuthor, getMemberStats } from "@/lib/stats";
import { isFinished } from "@/lib/shelf";
import { formatDate, normalize, plural } from "@/lib/utils";
import type { LibraryData, Member } from "@/lib/types";

const statuses = [
  { id: "finished", label: "Прочитано", empty: "Здесь будут ваши прочитанные книги", hint: "Сохраняйте истории, которые остались с вами, и делитесь впечатлениями." },
  { id: "reading", label: "Читаю", empty: "Место для вашей следующей истории", hint: "Добавьте книгу, которую читаете сейчас. Пусть она всегда будет под рукой." },
  { id: "planned", label: "Хочу прочитать", empty: "Хорошие книги начинаются с желания", hint: "Собирайте здесь находки и советы друзей, чтобы вернуться к ним позже." },
] as const;
type ShelfWorkspaceProps = {
  member: Member; data: LibraryData; own: boolean; profileActions?: ReactNode; addAction?: ReactNode;
  onEdit: (bookId: string) => void; onRemove: (id: string) => Promise<void>;
};
export function MemberShelf({ member, profileActions }: { member: Member; profileActions?: ReactNode }) {
  const { data, me, removeRead } = useLibrary();
  const [editingBook, setEditingBook] = useState<string | null>(null);
  const own = me?.id === member.id;
  return <>
    <ShelfWorkspace member={member} data={data} own={own} profileActions={profileActions}
      addAction={own ? <AddBookButton label="Добавить книгу" /> : undefined} onEdit={setEditingBook} onRemove={removeRead} />
    <AddReadModal open={editingBook !== null} presetBookId={editingBook ?? ""} onClose={() => setEditingBook(null)} />
  </>;
}
export function ShelfWorkspace({ member, data, own, profileActions, addAction, onEdit, onRemove }: ShelfWorkspaceProps) {
  const [view, setView] = useState<(typeof statuses)[number]["id"] | "overlaps">("finished");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const menuRoot = useRef<HTMLDivElement>(null);
  const personalReads = data.reads.filter(read => read.memberId === member.id);
  const stats = getMemberStats(data).find(item => item.id === member.id);
  const favoriteAuthor = member.favoriteAuthors?.[0] || getFavoriteAuthor(data, member.id);
  const active = statuses.find(status => status.id === view) ?? statuses[0];
  const tab = active.id;
  const showOverlaps = own && view === "overlaps";
  const tokens = normalize(query).split(" ").filter(Boolean);
  const bookMap = new Map(data.books.map(book => [book.id, book]));
  const entries = personalReads.filter(read => (read.status ?? "finished") === tab).flatMap(read => {
    const book = bookMap.get(read.bookId);
    return book && tokens.every(token => normalize(book.title + " " + book.author).includes(token)) ? [{ read, book }] : [];
  }).sort((a, b) => {
    if (sort === "title") return a.book.title.localeCompare(b.book.title, "ru");
    if (sort === "rating") return b.read.rating - a.read.rating;
    return (b.read.finishedAt || b.read.createdAt).localeCompare(a.read.finishedAt || a.read.createdAt);
  });
  useEffect(() => {
    if (!menuId) return;
    const closeOutside = (event: PointerEvent) => { if (!menuRoot.current?.contains(event.target as Node)) setMenuId(null); };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { document.getElementById("book-actions-" + menuId)?.focus(); setMenuId(null); }
    };
    document.addEventListener("pointerdown", closeOutside); document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [menuId]);
  async function remove(id: string, title: string) {
    setMenuId(null);
    if (!window.confirm("Убрать «" + title + "» с вашей полки?")) return;
    setBusy(id); setError("");
    try { await onRemove(id); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Не удалось убрать книгу. Попробуйте ещё раз."); }
    finally { setBusy(null); }
  }
  return <div className="shelf-workspace">
    <header className="shelf-page-heading"><div><span className="eyebrow">{own ? "Личное пространство" : "Наш книжный круг"}</span>
      <h1>{own ? "Моя полка" : "Книжная полка"}<span className="heading-dot">.</span></h1>
      <p>{own ? "Истории, которые вы выбираете. Впечатления, которые остаются." : "Книги и впечатления участника клуба · " + member.name}</p>
    </div>{addAction}</header>
    <div className="shelf-layout">
      <aside className="shelf-profile" aria-label="Профиль читателя">
        <div className="shelf-profile-identity"><Avatar member={member} size="lg" /><span className="shelf-profile-caption">Читатель клуба</span><h2>{member.name}</h2></div>
        <div className="shelf-profile-numbers"><div><strong>{stats?.booksRead ?? 0}</strong><span>прочитано</span></div><div><strong>{stats?.average ? stats.average.toFixed(1) : "—"}<Star size={13} aria-hidden="true" /></strong><span>средняя оценка</span></div></div>
        {(member.favoriteGenres?.length || member.favoriteAuthors?.length || personalReads.some(isFinished)) ? <div className="shelf-preferences">
          {!!member.favoriteGenres?.length && <div><h3>Любимые жанры</h3><div className="shelf-genre-tags">{member.favoriteGenres.map(genre => <span key={genre}>{genre}</span>)}</div></div>}
          {favoriteAuthor !== "Пока не определён" && <div><h3>{member.favoriteAuthors?.length ? "Любимые авторы" : "Часто на полке"}</h3><p>{member.favoriteAuthors?.length ? member.favoriteAuthors.join(", ") : favoriteAuthor}</p></div>}
        </div> : <p className="shelf-profile-note">{own ? "Добавьте любимые жанры и авторов — пусть полка расскажет о вас чуть больше." : "У каждой полки свой характер. Здесь он ещё только складывается."}</p>}
        {profileActions && <div className="shelf-profile-actions">{profileActions}</div>}
        <div className="shelf-profile-footnote"><Bookmark size={16} aria-hidden="true" /><span>Часть нашей общей библиотеки</span></div>
      </aside>
      <section className="shelf-library" aria-label="Разделы полки">
        <div className={own ? "shelf-status-tabs shelf-status-tabs-own" : "shelf-status-tabs"} role="group" aria-label="Разделы полки">
          {statuses.map(status => <button key={status.id} type="button" aria-pressed={!showOverlaps && tab === status.id} className={!showOverlaps && tab === status.id ? "is-active" : ""} onClick={() => { setView(status.id); setQuery(""); setMenuId(null); }}>{status.label}<span>{personalReads.filter(read => (read.status ?? "finished") === status.id).length}</span></button>)}
          {own && <button type="button" aria-pressed={showOverlaps} className={showOverlaps ? "is-active" : ""} onClick={() => { setView("overlaps"); setMenuId(null); }}>Общие книги</button>}
        </div>
        {showOverlaps ? <ReadingOverlaps data={data} memberId={member.id} hasFinishedBooks={personalReads.some(isFinished)} /> : <>
        <div className="shelf-toolbar">
          <label className="shelf-search"><Search size={18} aria-hidden="true" /><span className="sr-only">Поиск на полке</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Найти книгу или автора" />{query && <button type="button" aria-label="Очистить поиск" onClick={() => setQuery("")}><X size={16} /></button>}</label>
          <label className="shelf-sort"><ArrowDownWideNarrow size={17} aria-hidden="true" /><span className="sr-only">Сортировка книг на полке</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="recent">Сначала новые</option><option value="title">По названию</option><option value="rating">По оценке</option></select></label>
        </div>
        <div className="shelf-results-line"><span>{query ? "Результаты поиска" : active.label}</span><span aria-live="polite">{plural(entries.length, ["книга", "книги", "книг"])}</span></div>
        {error && <p className="form-error shelf-error" role="alert">{error}</p>}
        {entries.length ? <div className="shelf-books-grid">{entries.map(({ read, book }) => <article className="shelf-book" key={read.id} aria-busy={busy === read.id}>
          <Link className="shelf-book-cover" href={"/books/" + book.id} aria-label={"Открыть книгу «" + book.title + "»"}><BookCover book={book} /></Link>
          <div className="shelf-book-rating">{tab === "finished" ? (read.rating > 0 ? <Stars value={read.rating} compact /> : <span className="shelf-unrated">Без оценки</span>) : <span className={"shelf-reading-label " + (tab === "reading" ? "is-reading" : "")}><span />{tab === "reading" ? "Читаю сейчас" : "В планах"}</span>}
            {own && <div className="shelf-book-actions" ref={menuId === read.id ? menuRoot : undefined}>
              <button id={"book-actions-" + read.id} className="shelf-more" type="button" aria-label={"Действия с книгой «" + book.title + "»"} aria-expanded={menuId === read.id} aria-controls={menuId === read.id ? "book-menu-" + read.id : undefined} disabled={busy !== null} onClick={() => setMenuId(menuId === read.id ? null : read.id)}><MoreHorizontal size={20} /></button>
              {menuId === read.id && <div className="shelf-book-menu" id={"book-menu-" + read.id}><button type="button" onClick={() => { setMenuId(null); onEdit(book.id); }}><Pencil size={15} />Изменить запись</button><button type="button" className="shelf-remove" onClick={() => void remove(read.id, book.title)}><Trash2 size={15} />Убрать с полки</button></div>}
            </div>}
          </div>
          <Link className="shelf-book-title" href={"/books/" + book.id}><h3>{book.title}</h3></Link><p className="shelf-book-author">{book.author}</p>
          {tab === "finished" && read.finishedAt && <time className="shelf-book-date" dateTime={read.finishedAt}>{formatDate(read.finishedAt)}</time>}
          {read.review && <p className="shelf-book-review">«{read.review}»</p>}
        </article>)}</div> : <div className="shelf-empty"><span className="shelf-empty-icon"><BookOpen size={28} strokeWidth={1.4} /></span><h3>{query ? "Пока ничего не нашлось" : active.empty}</h3><p>{query ? "Попробуйте другое название или имя автора." : active.hint}</p>{query ? <button type="button" className="button button-light" onClick={() => setQuery("")}>Сбросить поиск</button> : <Link className="shelf-catalog-link" href="/catalog">Найти книгу в каталоге<ArrowUpRight size={17} /></Link>}</div>}
        </>}
      </section>
    </div>
  </div>;
}
