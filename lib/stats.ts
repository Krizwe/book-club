import { isFinished } from "./shelf";
import type { BookStats, LibraryData, MemberStats } from "./types";

export function getReadingOverlaps(data: LibraryData, memberId: string) {
  const finishedReads = data.reads.filter(isFinished);
  const ownBookIds = new Set(finishedReads.filter(read => read.memberId === memberId).map(read => read.bookId));
  const ownBooks = new Map(data.books.filter(book => ownBookIds.has(book.id)).map(book => [book.id, book]));
  const sharedBookIdsByMember = new Map<string, Set<string>>();

  for (const { memberId: readerId, bookId } of finishedReads) {
    if (readerId === memberId || !ownBooks.has(bookId)) continue;
    const sharedBookIds = sharedBookIdsByMember.get(readerId) ?? new Set<string>();
    sharedBookIds.add(bookId);
    sharedBookIdsByMember.set(readerId, sharedBookIds);
  }

  return data.members.flatMap(member => {
    const sharedBookIds = sharedBookIdsByMember.get(member.id);
    if (!sharedBookIds) return [];
    const books = [...sharedBookIds].flatMap(bookId => ownBooks.get(bookId) ?? [])
      .sort((a, b) => a.title.localeCompare(b.title, "ru"));
    return [{ member, books }];
  }).sort((a, b) => b.books.length - a.books.length || a.member.name.localeCompare(b.member.name, "ru"));
}

export function getBookStats(data: LibraryData): BookStats[] {
  return data.books.map((book) => {
    const reads = data.reads.filter((read) => read.bookId === book.id && isFinished(read));
    const rated = reads.filter(read => read.rating > 0);
    const average = rated.length ? rated.reduce((sum, read) => sum + read.rating, 0) / rated.length : 0;
    return { ...book, readers: new Set(reads.map((read) => read.memberId)).size, average, ratings: rated.length };
  });
}

export function getMemberStats(data: LibraryData): MemberStats[] {
  return data.members.map((member) => {
    const reads = data.reads.filter((read) => read.memberId === member.id && isFinished(read));
    const rated = reads.filter(read => read.rating > 0);
    return { ...member, booksRead: reads.length, average: rated.length ? rated.reduce((sum, read) => sum + read.rating, 0) / rated.length : 0 };
  });
}

export function getOverview(data: LibraryData) {
  const finished = data.reads.filter(isFinished);
  const rated = finished.filter((read) => read.rating > 0);
  return {
    books: new Set(finished.map((read) => read.bookId)).size,
    reads: finished.length,
    members: data.members.length,
    average: rated.length ? rated.reduce((sum, read) => sum + read.rating, 0) / rated.length : 0,
  };
}

export function getFavoriteAuthor(data: LibraryData, memberId: string) {
  const counts = new Map<string, number>();
  for (const read of data.reads.filter((item) => item.memberId === memberId && isFinished(item))) {
    const author = data.books.find((book) => book.id === read.bookId)?.author;
    if (author) counts.set(author, (counts.get(author) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Пока не определён";
}
