import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { readdirSync } from "node:fs";
import { resize } from "../src/components/ui/resizable.ts";
import { Chat, messageText } from "../src/lib/chat.ts";
import { slug } from "../src/gallery/demo.ts";
import { entries, sections } from "../src/gallery/registry.ts";

const examples = Object.values(sections).flatMap(({ entries, title }) =>
  entries.flatMap(([name, { examples }]) =>
    examples.map(({ demo, name: example }) => [`${title === "Components" ? "" : title === "Blocks" ? "blocks/" : "ai/"}${name}: ${example}`, demo] as const),
  ),
);
const example = (label: string) => examples.find(([key]) => key === label)![1];
const button = (name: string) => HtmlLocator.role("button", { name });

it("shows every component", () => {
  const files = readdirSync(new URL("../src/components/ui", import.meta.url)).map((file) => file.replace(".ts", ""));
  // The date picker is a recipe of two components, without a file of its own.
  expect(entries.map(([name]) => name).filter((name) => name !== "date-picker").sort()).toEqual(files.sort());
});

it("shows every AI element", () => {
  const files = readdirSync(new URL("../src/components/ai-elements", import.meta.url)).map((file) => file.replace(".ts", ""));
  expect(sections["ai-elements"].entries.map(([name]) => name)).toEqual(files.sort());
});

it("gives each state of a block its own address", () => {
  for (const [, { examples }] of sections.blocks.entries) {
    expect(new Set(examples.map(({ name }) => slug(name))).size).toBe(examples.length);
  }
});

it.effect.each(examples)("mounts %s", ([, demo]) =>
  Effect.gen(function* () {
    // A play fails on an error in the view, a mount or a Command.
    yield* HtmlPlay.make(demo, {});
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("asks for an answer before the next question", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("questionnaire: Default"), {});
    yield* play.click(button("Next"));
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("Answer this question to go on.");
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it("resizes two panels and stops at the smallest size", () => {
  expect(resize([50, 50], 0, 20, 10)).toEqual([70, 30]);
  expect(resize([50, 50], 0, 80, 10)).toEqual([90, 10]);
  expect(resize([20, 30, 50], 1, -80, 10)).toEqual([20, 10, 70]);
});

const approval = new Chat()
  .user("Clean up")
  .assistant(({ writer }) => writer.tool("run", { input: "rm", needsApproval: true, output: "" }))
  .assistant(({ approved, writer }) => writer.text(approved ? "Removed it." : "Left it."))
  .user("Thanks")
  .assistant(({ writer }) => writer.text("Any time."));

it("stops a scripted turn at an approval and goes on with the answer", () => {
  expect(approval.frames(1, false).at(-1)!.parts).toMatchObject([{ state: "approval-requested" }]);
  expect(approval.resume("turn-1")).toBe(2);
  expect(approval.frames(2, true).at(-1)!.parts).toMatchObject([{ state: "output-available" }, { text: "Removed it." }]);
  expect(approval.frames(2, false).at(-1)!.parts).toMatchObject([{ state: "output-denied" }, { text: "Left it." }]);
});

it("offers the next scripted message, also after a restore", () => {
  const all = approval.get();
  expect(all.map(messageText)).toEqual(["Clean up", "Removed it.", "Thanks", "Any time."]);
  expect(approval.next([])?.id).toBe("turn-0");
  expect(approval.next(all.slice(0, 2))?.id).toBe("turn-3");
  expect(approval.next(all)).toBeUndefined();
});

it.effect("restores a checkpoint", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("ai/checkpoint: Default"), {});
    yield* play.click(button("Restore to Button renamed"));
    yield* play.expect(button("Continue")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("logs in, and says why it failed", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("blocks/login-03: Wrong password"), {});
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("The email or password is wrong.");
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("pages through the documents", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("blocks/dashboard-01: Default"), {});
    yield* play.expect(button("Cover page")).toExist();
    yield* play.click(button("Go to next page"));
    yield* play.expect(button("Cover page")).toBeAbsent();
    yield* play.expect(button("Advantages Over Current Technologies")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
