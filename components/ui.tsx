"use client";

import Image from "next/image";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { BookStats, Member } from "@/lib/types";
import { initials, plural } from "@/lib/utils";

const coverColors = ["#3f5d50", "#9a5c47", "#4d5964", "#806b4e", "#6f4e58", "#315a64"];

export function Stars({ value, compact = false }: { value: number; compact?: boolean }) {
  const rounded = Math.round(value);
  return <span className="stars" aria-label={`Оценка ${value.toFixed(1)} из 5`}><span aria-hidden>{Array.from({ length: 5 }, (_, index) => index < rounded ? "★" : "☆").join("")}</span>{!compact && value > 0 && <b>{value.toFixed(1)}</b>}</span>;
}

export function Avatar({ member, size = "md" }: { member: Member; size?: "sm" | "md" | "lg" }) {
  return <span className={`avatar avatar-${size}`} aria-hidden>{member.avatarUrl ? <Image unoptimized src={member.avatarUrl} alt="" fill sizes="80px" /> : initials(member.name)}</span>;
}

export function BookCover({ book, size = "card" }: { book: Pick<BookStats, "id" | "title" | "author" | "coverUrl">; size?: "card" | "detail" | "small" }) {
  const color = coverColors[book.title.length % coverColors.length];
  return <div className={`book-cover cover-${size}`} style={{ backgroundColor: color }}>
    {book.coverUrl ? <Image unoptimized src={book.coverUrl} alt={`Обложка книги «${book.title}»`} fill sizes={size === "detail" ? "320px" : "220px"} /> : <><span>{book.title}</span><small>{book.author}</small></>}
  </div>;
}

export function BookCard({ book, commentCount }: { book: BookStats; commentCount?: number }) {
  return <Link className="book-card" href={`/books/${book.id}`}>
    <BookCover book={book} />
    <div className="book-card-copy"><h3>{book.title}</h3><p>{book.author}</p><Stars value={book.average} /><div className="book-card-meta"><small>{book.readers ? plural(book.readers, ["читатель", "читателя", "читателей"]) : "Ещё никто не прочитал"}</small>{commentCount !== undefined && <small className="book-comment-count"><MessageCircle size={13} aria-hidden/>{plural(commentCount, ["комментарий", "комментария", "комментариев"])}</small>}</div></div>
  </Link>;
}

export function EmptyState({ onAdd }: { onAdd?: () => void }) {
  return <div className="empty-state"><span aria-hidden>☕</span><h2>Здесь пока пусто</h2><p>Добавьте первую прочитанную книгу — и здесь появится книжная полка.</p>{onAdd && <button className="button" onClick={onAdd}>Добавить книгу</button>}</div>;
}

export function StatCard({ value, label }: { value: string | number; label: string }) {
  return <div className="stat-card"><strong>{value}</strong><span>{label}</span></div>;
}
