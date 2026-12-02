"use client";

import { isFinished } from "@/lib/shelf";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AddBookButton } from "@/components/add-buttons";
import { BookCard, EmptyState } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { getBookStats } from "@/lib/stats";
import { normalize, plural } from "@/lib/utils";

export default function CatalogPage() {
  const { data }=useLibrary(); const [query,setQuery]=useState(""); const [sort,setSort]=useState("recent"); const [member,setMember]=useState("");
  const commentCounts=useMemo(()=>data.comments.reduce((counts,comment)=>counts.set(comment.bookId,(counts.get(comment.bookId)??0)+1),new Map<string,number>()),[data.comments]);
  const books=useMemo(()=>getBookStats(data).filter(book=>(normalize(book.title).includes(normalize(query))||normalize(book.author).includes(normalize(query)))&&(!member||data.reads.some(read=>isFinished(read)&&read.memberId===member&&read.bookId===book.id))).sort((a,b)=>sort==="popular"?b.readers-a.readers:sort==="rating"?b.average-a.average:sort==="title"?a.title.localeCompare(b.title,"ru"):b.createdAt.localeCompare(a.createdAt)),[data,query,sort,member]);
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">Общая коллекция</span><h1>Каталог книг</h1><p>Книги, о которых мы спорили, думали и рассказывали друг другу.</p></div><AddBookButton/></div><div className="filters"><label className="search"><Search/><input aria-label="Поиск по книгам" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название или автор"/></label><select aria-label="Сортировка" value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Недавно добавленные</option><option value="popular">Самые популярные</option><option value="rating">Высоко оценённые</option><option value="title">По названию</option></select><select aria-label="Фильтр по участнику" value={member} onChange={e=>setMember(e.target.value)}><option value="">Все участники</option>{data.members.map(m=><option key={m.id} value={m.id}>Прочитал: {m.name}</option>)}</select></div><p className="result-count">{plural(books.length,["книга","книги","книг"])} на полке</p>{books.length?<div className="book-grid">{books.map(book=><BookCard key={book.id} book={book} commentCount={commentCounts.get(book.id)??0}/>)}</div>:<EmptyState/>}</div>;
}
