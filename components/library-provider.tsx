"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { seedData } from "@/lib/seed";
import type { AddCommentInput, AddReadInput, Comment, LibraryData, Member } from "@/lib/types";
import { normalize } from "@/lib/utils";

type ContextValue = {
  data: LibraryData;
  ready: boolean;
  addMember: (name: string, avatarUrl?: string) => Promise<Member>;
  addRead: (input: AddReadInput) => Promise<void>;
  addComment: (input: AddCommentInput) => Promise<void>;
  deleteBook: (id: string, password: string) => Promise<void>;
  deleteMember: (id: string, password: string) => Promise<void>;
};

const LibraryContext = createContext<ContextValue | null>(null);
const storageKey = "knizhnaya-polka-demo-v1";

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LibraryData>(seedData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try { const restored = JSON.parse(stored) as LibraryData; queueMicrotask(() => setData({ ...restored, comments: restored.comments ?? [] })); } catch { localStorage.removeItem(storageKey); }
    }
    fetch("/api/data").then(async (response) => {
      if (response.ok) {
        const loaded = await response.json() as LibraryData;
        setData({ ...loaded, comments: loaded.comments ?? [] });
      }
    }).catch(() => undefined).finally(() => setReady(true));
  }, []);

  const persist = (next: LibraryData) => { setData(next); localStorage.setItem(storageKey, JSON.stringify(next)); };

  const addMember = async (name: string, avatarUrl?: string) => {
    const response = await fetch("/api/data", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "member", name, avatarUrl }) });
    if (response.ok) {
      const member = await response.json() as Member;
      setData((current) => ({ ...current, members: [...current.members, member] }));
      return member;
    }
    if (response.status !== 503) throw new Error((await response.json() as { error?: string }).error ?? "Не удалось добавить участника");
    const member: Member = { id: crypto.randomUUID(), name: name.trim(), avatarUrl: avatarUrl || null, createdAt: new Date().toISOString() };
    persist({ ...data, members: [...data.members, member] });
    return member;
  };

  const addRead = async (input: AddReadInput) => {
    const response = await fetch("/api/data", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "read", ...input }) });
    if (response.ok) {
      const next = await response.json() as LibraryData;
      setData(next);
      return;
    }
    if (response.status !== 503) throw new Error((await response.json() as { error?: string }).error ?? "Не удалось сохранить прочтение");
    let book = input.existingBookId ? data.books.find((item) => item.id === input.existingBookId) : data.books.find((item) => normalize(item.title) === normalize(input.title) && normalize(item.author) === normalize(input.author));
    const books = [...data.books];
    if (!book) {
      book = { id: crypto.randomUUID(), title: input.title.trim(), author: input.author.trim(), coverUrl: input.coverUrl || null, createdAt: new Date().toISOString() };
      books.push(book);
    }
    if (data.reads.some((read) => read.memberId === input.memberId && read.bookId === book.id)) throw new Error("Эта книга уже есть на полке выбранного участника");
    persist({ ...data, books, reads: [{ id: crypto.randomUUID(), memberId: input.memberId, bookId: book.id, rating: input.rating, finishedAt: input.finishedAt || new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString() }, ...data.reads] });
  };

  const addComment = async (input: AddCommentInput) => {
    const response = await fetch("/api/data", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "comment", ...input }) });
    if (response.ok) {
      const comment = await response.json() as Comment;
      setData((current) => ({ ...current, comments: [comment, ...current.comments] }));
      return;
    }
    if (response.status !== 503) throw new Error((await response.json() as { error?: string }).error ?? "Не удалось добавить комментарий");
    const body = input.body.trim();
    if (!body || body.length > 1000) throw new Error("Комментарий должен содержать от 1 до 1000 символов");
    const comment: Comment = { id: crypto.randomUUID(), ...input, body, createdAt: new Date().toISOString() };
    persist({ ...data, comments: [comment, ...data.comments] });
  };

  const deleteEntity = async (kind: "book" | "member", id: string, password: string) => {
    const response = await fetch("/api/data", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id, password }) });
    if (!response.ok) {
      const result = await response.json() as { error?: string; demo?: boolean };
      if (response.status !== 503 || !result.demo) throw new Error(result.error ?? "Не удалось удалить запись");
    }
    const next = kind === "book"
      ? { ...data, books: data.books.filter((book) => book.id !== id), reads: data.reads.filter((read) => read.bookId !== id), comments: data.comments.filter((comment) => comment.bookId !== id) }
      : { ...data, members: data.members.filter((member) => member.id !== id), reads: data.reads.filter((read) => read.memberId !== id), comments: data.comments.filter((comment) => comment.memberId !== id) };
    persist(next);
  };

  return <LibraryContext.Provider value={{ data, ready, addMember, addRead, addComment, deleteBook: (id, password) => deleteEntity("book", id, password), deleteMember: (id, password) => deleteEntity("member", id, password) }}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside LibraryProvider");
  return value;
}
