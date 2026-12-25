import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { readdirSync } from "node:fs";
import { resize } from "#components/ui/resizable";
import { Chat, messageText } from "#components/ui/lib/chat";
import { slug } from "#gallery/demo";
import { entries, sections } from "#gallery/registry";

const examples = Object.values(sections).flatMap(({ entries, title }) =>
  entries.flatMap(([name, { examples }]) =>
    examples.map(({ demo, name: example, step }) => [`${title === "Components" ? "" : title === "AI Elements" ? "ai/" : `${title.toLowerCase()}/`}${name}${step ? `/${step}` : ""}: ${example}`, demo] as const),
  ),
);
const example = (label: string) => examples.find(([key]) => key === label)![1];
const button = (name: string) => HtmlLocator.role("button", { name });

it("shows every component", () => {
  const files = readdirSync(new URL("../src/components/ui", import.meta.url)).filter((file) => file.endsWith(".ts")).map((file) => file.replace(".ts", ""));
  // The date picker is a recipe of two components, without a file of its own.
  expect(entries.map(([name]) => name).filter((name) => name !== "date-picker").sort()).toEqual(files.sort());
});

it("shows every AI element", () => {
  const files = readdirSync(new URL("../src/components/ui/ai-elements", import.meta.url)).map((file) => file.replace(".ts", ""));
  expect(sections["ai-elements"].entries.map(([name]) => name)).toEqual(files.sort());
});

it("gives each state of a screen or block its own address", () => {
  for (const [, { examples }] of [...sections.screens.entries, ...sections.blocks.entries]) {
    expect(new Set(examples.map(({ name, step = "" }) => `${slug(step)}/${slug(name)}`)).size).toBe(examples.length);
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

it.effect("doesn't send a code to half an address", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/log-in/Start: Default"), {});
    yield* play.click(button("Continue with email"));
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("Enter a full email address, such as name@example.com.");
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("goes back from the code to the address", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/log-in/Code: Wrong code"), {});
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("That code isn't right. Check it and try again.");
    yield* play.click(button("Use another email"));
    yield* play.expect(button("Continue with email")).toExist();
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
