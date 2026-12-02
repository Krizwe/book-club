import type { LibraryData, Read } from "./types";
export const isFinished = (read: Read) => !read.status || read.status === "finished";
export function recentBooks(data: LibraryData, limit = 4) {
  const groups = new Map<string, Read[]>();
  for (const read of [...data.reads].filter(isFinished).sort((a,b) => b.createdAt.localeCompare(a.createdAt))) {
    if (!data.books.some(book => book.id === read.bookId)) continue;
    const group = groups.get(read.bookId) ?? [];
    group.push(read); groups.set(read.bookId, group);
  }
  return [...groups].slice(0, limit);
}
