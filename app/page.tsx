"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Quote } from "lucide-react";
import { AddBookButton } from "@/components/add-buttons";
import { Avatar, BookCard, BookCover, Stars, StatCard } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { getBookStats, getMemberStats, getOverview } from "@/lib/stats";

export default function Home() {
  const { data } = useLibrary(); const overview = getOverview(data); const bookStats = getBookStats(data); const memberStats = getMemberStats(data);
  const recent = [...data.reads].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,4);
  const popular = [...bookStats].sort((a,b) => b.readers-a.readers).slice(0,4);
  const active = [...memberStats].sort((a,b) => b.booksRead-a.booksRead).slice(0,5);
  return <>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><BookOpen size={16}/>Наша общая библиотека</div><h1>Книжная полка<br/><em>клуба</em></h1><p>Все книги, которые мы прочитали — вместе и по отдельности.</p><AddBookButton light/></div><div className="hero-quote"><Quote/><p>«Книги — это способ разговаривать с людьми, которых ты никогда не встретишь»</p><span>— наш маленький читательский ритуал</span></div></section>
    <div className="page home-page">
      <section aria-labelledby="overview"><div className="section-heading"><div><span>В нескольких числах</span><h2 id="overview">Наша полка растёт</h2></div></div><div className="stats-grid"><StatCard value={overview.books} label="уникальных книг"/><StatCard value={overview.reads} label="всего прочтений"/><StatCard value={overview.members} label="участников"/><StatCard value={overview.average.toFixed(1)} label="средняя оценка"/></div></section>
      <section><div className="section-heading"><div><span>Свежие истории</span><h2>Недавно прочитали</h2></div></div><div className="recent-list">{recent.map((read) => { const member=data.members.find(x=>x.id===read.memberId)!; const book=bookStats.find(x=>x.id===read.bookId)!; return <Link href={`/books/${book.id}`} className="recent-item" key={read.id}><BookCover book={book} size="small"/><div className="recent-copy"><div><Avatar member={member} size="sm"/><p><strong>{member.name}</strong> прочитал{member.name === "Анна" || member.name === "Катя" || member.name === "Софья" || member.name === "Вера" ? "а" : ""}</p></div><h3>{book.title}</h3><span>{book.author}</span><Stars value={read.rating} compact/></div></Link>; })}</div></section>
      <section><div className="section-heading"><div><span>Выбор клуба</span><h2>Самые популярные</h2></div><Link href="/catalog">Весь каталог <ArrowRight size={17}/></Link></div><div className="book-grid compact-grid">{popular.map(book => <BookCard key={book.id} book={book}/>)}</div></section>
      <section className="reader-section"><div><span className="eyebrow">Книжные исследователи</span><h2>Самые активные читатели</h2><p>Каждая прочитанная книга добавляет ещё одну историю на нашу общую полку.</p><Link className="text-link" href="/members">Все участники <ArrowRight size={17}/></Link></div><ol className="leader-list">{active.map((member,index)=><li key={member.id}><b>{String(index+1).padStart(2,"0")}</b><Avatar member={member}/><Link href={`/members/${member.id}`}>{member.name}</Link><span>{member.booksRead} книг</span></li>)}</ol></section>
    </div>
  </>;
}
