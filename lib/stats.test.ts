import { describe, expect, it } from "vitest";
import { seedData } from "./seed";
import { getBookStats, getOverview } from "./stats";
import { normalize } from "./utils";

describe("library helpers", () => {
  it("computes overview", () => expect(getOverview(seedData)).toMatchObject({ books: 20, reads: 40, members: 7 }));
  it("normalizes common title variants", () => expect(normalize("  Мастер  И «Маргарита» ")).toBe("мастер и маргарита"));
  it("aggregates every book", () => expect(getBookStats(seedData)).toHaveLength(20));
});
