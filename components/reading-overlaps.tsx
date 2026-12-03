import Link from "next/link";
import { ArrowUpRight, ChevronDown, Users } from "lucide-react";
import { getReadingOverlaps } from "@/lib/stats";
import type { LibraryData } from "@/lib/types";
import { plural } from "@/lib/utils";
import { Avatar } from "./ui";

export function ReadingOverlaps({ data, memberId, hasFinishedBooks }: {
  data: LibraryData;
  memberId: string;
  hasFinishedBooks: boolean;
}) {
  const overlaps = getReadingOverlaps(data, memberId);

  if (!overlaps.length) return <div className="shelf-empty shelf-overlaps-empty">
    <span className="shelf-empty-icon"><Users size={28} strokeWidth={1.4} aria-hidden="true" /></span>
    <h2>{hasFinishedBooks ? "Пока нет общих книг" : "Пока нет прочитанных книг"}</h2>
    <p>{hasFinishedBooks
      ? "Здесь появятся коллеги, с которыми вы прочитали хотя бы одну общую книгу."
      : "Отметьте книги прочитанными, чтобы увидеть, кто из коллег тоже их прочитал."}</p>
  </div>;

  return <section aria-label="Коллеги с общими книгами">
    <ol className="shelf-overlaps" role="list">
      {overlaps.map(({ member, books }) => <li key={member.id}>
        <details className="shelf-overlap">
          <summary>
            <span aria-hidden="true"><Avatar member={member} /></span>
            <span className="shelf-overlap-name">{member.name}</span>
            <span className="shelf-overlap-count">{plural(books.length, ["общая книга", "общие книги", "общих книг"])}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="shelf-overlap-content">
            <ul className="shelf-overlap-books">
              {books.map(book => <li key={book.id}>
                <Link href={`/books/${book.id}`}>{book.title}</Link>
                <span>{book.author}</span>
              </li>)}
            </ul>
            <Link className="shelf-catalog-link" href={`/members/${member.id}`}>
              Открыть полку <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </details>
      </li>)}
    </ol>
  </section>;
}
