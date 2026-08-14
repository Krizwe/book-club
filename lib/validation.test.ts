import { describe, expect, it } from "vitest";
import { commentSchema, deleteSchema } from "./validation";

describe("commentSchema", () => {
  it("trims and accepts a valid comment", () => {
    const result = commentSchema.parse({ memberId: "m1", bookId: "b1", body: "  Хорошая книга  " });
    expect(result.body).toBe("Хорошая книга");
  });

  it("rejects empty and oversized comments", () => {
    expect(commentSchema.safeParse({ memberId: "m1", bookId: "b1", body: "   " }).success).toBe(false);
    expect(commentSchema.safeParse({ memberId: "m1", bookId: "b1", body: "а".repeat(1001) }).success).toBe(false);
  });
});

describe("deleteSchema", () => {
  it("accepts only supported entity kinds with an id", () => {
    expect(deleteSchema.safeParse({ kind: "book", id: "b1" }).success).toBe(true);
    expect(deleteSchema.safeParse({ kind: "member", id: "m1" }).success).toBe(true);
    expect(deleteSchema.safeParse({ kind: "comment", id: "c1" }).success).toBe(false);
    expect(deleteSchema.safeParse({ kind: "book", id: "" }).success).toBe(false);
  });
});
