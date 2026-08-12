export type Member = { id: string; name: string; avatarUrl: string | null; createdAt: string };
export type Book = { id: string; title: string; author: string; coverUrl: string | null; createdAt: string };
export type Read = { id: string; memberId: string; bookId: string; rating: number; finishedAt: string; createdAt: string };
export type LibraryData = { members: Member[]; books: Book[]; reads: Read[] };
export type BookStats = Book & { readers: number; average: number; ratings: number };
export type MemberStats = Member & { booksRead: number; average: number };

export type AddReadInput = {
  memberId: string;
  title: string;
  author: string;
  coverUrl?: string;
  rating: number;
  finishedAt?: string;
  existingBookId?: string;
};
