import type { BookStats, LibraryData, MemberStats } from "./types";

export function getBookStats(data: LibraryData): BookStats[] {
  return data.books.map((book) => {
    const reads = data.reads.filter((read) => read.bookId === book.id);
    const average = reads.length ? reads.reduce((sum, read) => sum + read.rating, 0) / reads.length : 0;
    return { ...book, readers: new Set(reads.map((read) => read.memberId)).size, average, ratings: reads.length };
  });
}

export function getMemberStats(data: LibraryData): MemberStats[] {
  return data.members.map((member) => {
    const reads = data.reads.filter((read) => read.memberId === member.id);
    return { ...member, booksRead: reads.length, average: reads.length ? reads.reduce((sum, read) => sum + read.rating, 0) / reads.length : 0 };
  });
}

export function getOverview(data: LibraryData) {
  const rated = data.reads.filter((read) => read.rating > 0);
  return {
    books: new Set(data.reads.map((read) => read.bookId)).size,
    reads: data.reads.length,
    members: data.members.length,
    average: rated.length ? rated.reduce((sum, read) => sum + read.rating, 0) / rated.length : 0,
  };
}

export function getFavoriteAuthor(data: LibraryData, memberId: string) {
  const counts = new Map<string, number>();
  for (const read of data.reads.filter((item) => item.memberId === memberId)) {
    const author = data.books.find((book) => book.id === read.bookId)?.author;
    if (author) counts.set(author, (counts.get(author) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Пока не определён";
}
