"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AddBookButton } from "@/components/add-buttons";
import { BookComments } from "@/components/book-comments";
import { DeleteEntityButton } from "@/components/delete-entity-button";
import { Avatar, BookCover, Stars } from "@/components/ui";
import { useLibrary } from "@/components/library-provider";
import { getBookStats } from "@/lib/stats";
import { formatDate, plural } from "@/lib/utils";

export default function BookPage(){const {id}=useParams<{id:string}>();const {data}=useLibrary();const book=getBookStats(data).find(item=>item.id===id);if(!book)return <div className="page empty-state"><span>📖</span><h1>Книга не найдена</h1><Link className="button" href="/catalog">Вернуться в каталог</Link></div>;const reads=data.reads.filter(read=>read.bookId===id).sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt));return <div className="page"><div className="book-detail"><BookCover book={book} size="detail"/><div className="book-detail-copy"><span className="eyebrow">На общей полке</span><h1>{book.title}</h1><p className="book-author">{book.author}</p><div className="book-metrics"><div><Stars value={book.average}/><span>средняя оценка</span></div><div><strong>{book.readers}</strong><span>{plural(book.readers,["читатель","читателя","читателей"]).split(" ").slice(1).join(" ")}</span></div></div><div className="entity-actions"><AddBookButton bookId={book.id} label="Я тоже прочитал"/><DeleteEntityButton kind="book" id={book.id} name={book.title} redirectTo="/catalog"/></div></div></div><section className="readers-block"><div className="section-heading"><div><span>Мнения клуба</span><h2>Кто прочитал</h2></div><p>{plural(reads.length,["оценка","оценки","оценок"])}</p></div><div className="reader-cards">{reads.map(read=>{const member=data.members.find(item=>item.id===read.memberId)!;return <Link href={`/members/${member.id}`} key={read.id}><Avatar member={member}/><div><strong>{member.name}</strong><span>{formatDate(read.finishedAt)}</span></div><Stars value={read.rating} compact/></Link>})}</div></section><BookComments bookId={book.id}/></div>}
