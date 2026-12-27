import { describe, expect, it } from "@effect/vitest";
import * as Schema from "effect/Schema";
import { MessageText, titleOf } from "../src/Chat/Message.ts";

describe("a chat's title", () => {
  it("is its first message on one line", () => {
    expect(titleOf("  How do I\n\nbake   bread?  ")).toBe("How do I bake bread?");
  });

  it("is cut to 100 characters without splitting a character", () => {
    expect(titleOf("a".repeat(100))).toBe("a".repeat(100));
    expect(titleOf("a".repeat(150))).toBe(`${"a".repeat(100)}…`);
    expect(titleOf("🍞".repeat(150))).toBe(`${"🍞".repeat(100)}…`);
  });
});

describe("a message", () => {
  const isMessage = Schema.is(MessageText);

  it("has more than spaces in it", () => {
    expect(isMessage("Hi")).toBe(true);
    expect(isMessage(" \n\t ")).toBe(false);
    expect(isMessage("")).toBe(false);
  });

  it("is at most 20,000 characters", () => {
    expect(isMessage("a".repeat(20_000))).toBe(true);
    expect(isMessage("a".repeat(20_001))).toBe(false);
  });
});
