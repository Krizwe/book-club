import { describe, expect, it } from "vitest";
import { seedData } from "./seed";
import { getBookStats, getOverview, getReadingOverlaps } from "./stats";
import type { LibraryData, Read } from "./types";
import { normalize } from "./utils";

describe("library helpers", () => {
  it("computes overview", () => expect(getOverview(seedData)).toMatchObject({ books: 20, reads: 40, members: 7 }));
  it("normalizes common title variants", () => expect(normalize("  Мастер  И «Маргарита» ")).toBe("мастер и маргарита"));
  it("aggregates every book", () => expect(getBookStats(seedData)).toHaveLength(20));
});

it("ranks colleagues by distinct books that both readers finished", () => {
  const data: LibraryData = {
    members: [
      ["me", "Я"], ["boris", "Борис"], ["anna", "Анна"],
      ["vera", "Вера"], ["gleb", "Глеб"],
    ].map(([id, name]) => ({ id, name, avatarUrl: null, createdAt: "" })),
    books: ["a", "b", "c", "d"].map(id => ({ id, title: id, author: "", coverUrl: null, createdAt: "" })),
    reads: [],
    comments: [],
  };
  const addRead = (memberId: string, bookId: string, status?: Read["status"]) => {
    data.reads.push({ id: String(data.reads.length), memberId, bookId, status, rating: 0, finishedAt: "", createdAt: "" });
  };
  addRead("me", "a", "finished");
  addRead("me", "b");
  addRead("me", "c", "reading");
  addRead("me", "d", "planned");
  addRead("vera", "b", "finished");
  addRead("vera", "a", "finished");
  addRead("vera", "a", "finished");
  addRead("anna", "a", "finished");
  addRead("anna", "b", "reading");
  addRead("boris", "b");
  addRead("boris", "d", "finished");
  addRead("gleb", "a", "planned");
  addRead("gleb", "c", "finished");

  expect(getReadingOverlaps(data, "me").map(({ member, books }) => [member.id, books.map(book => book.id)]))
    .toEqual([["vera", ["a", "b"]], ["anna", ["a"]], ["boris", ["b"]]]);
  expect(getReadingOverlaps(data, "unknown")).toEqual([]);
});
