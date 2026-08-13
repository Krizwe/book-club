import { describe, expect, it } from "vitest";
import { commentSchema } from "./validation";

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
