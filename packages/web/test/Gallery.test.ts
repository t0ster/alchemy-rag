import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { TestClock } from "effect/testing";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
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
  // Keep the public gallery routes independent of the tool names.
  const tools: Record<string, string> = { "run-command.tool": "tool", "search-documents.tool": "document-search" };
  expect(sections["ai-elements"].entries.map(([name]) => name)).toEqual(files.map((file) => tools[file] ?? file).sort());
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

it.effect("sends only once there is more than spaces in the box", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: New chat"), {});
    const box = HtmlLocator.role("textbox", { name: "Message" });
    yield* play.expect(button("Send")).toBeDisabled();
    yield* play.type(box, "   ");
    yield* play.expect(button("Send")).toBeDisabled();
    yield* play.type(box, "Add a dark mode toggle.");
    yield* play.expect(button("Send")).toBeEnabled();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("shows your message at once, then the agent's reply as it comes", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: New chat"), {});
    const thread = HtmlLocator.role("log");
    yield* play.click(button("Find unused dependencies"));
    yield* play.expect(Locator.inside(thread, Locator.text("Find unused dependencies"))).toExist();
    yield* play.expect(Locator.inside(thread, Locator.text("Working"))).toExist();
    yield* play.expect(button("Stop")).toExist();
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.inside(thread, Locator.text("Should I remove them?"))).toExist();
    // The task's next message, offered once the reply is done.
    yield* play.click(button("Yes, remove them"));
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.inside(thread, Locator.text("Removed all three, and the build still passes."))).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("opens a command the agent ran on its output", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answered"), {});
    const output = Locator.text("Unused dependencies (3)", { exact: false });
    yield* play.expect(output).toBeAbsent();
    yield* play.click(button("Ran npx knip --dependencies"));
    yield* play.expect(output).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("writes the last reply again", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answered"), {});
    const thread = HtmlLocator.role("log");
    yield* play.click(button("Retry"));
    yield* play.expect(Locator.inside(thread, Locator.text("Should I remove them?"))).toBeAbsent();
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.inside(thread, Locator.text("Should I remove them?"))).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("sends your changed message in place of the old one", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answered"), {});
    const thread = HtmlLocator.role("log");
    yield* play.click(button("Edit"));
    yield* play.type(HtmlLocator.role("textbox", { name: "Your message" }), "Fix the failing build");
    yield* play.click(Locator.inside(thread, button("Send")));
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.inside(thread, Locator.text("Find unused dependencies"))).toBeAbsent();
    yield* play.expect(Locator.inside(thread, Locator.text("Should I remove them?"))).toBeAbsent();
    yield* play.expect(Locator.inside(thread, Locator.text("Fix the failing build"))).toExist();
    yield* play.expect(button("Add a test so it doesn't break again")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("links the document answer to the pages it cites", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Document search"), {});
    yield* TestClock.adjust("1 second");
    yield* play.expect(Locator.text("Searching documents", { exact: false })).toExist();
    yield* TestClock.adjust("10 seconds");
    yield* play.click(button("Searched documents for “Hubble optics and pointing accuracy”"));
    yield* play.expect(Locator.text("Hubble uses reaction wheels to turn and gyroscopes to measure its motion.")).toExist();
    for (const page of [1, 2]) {
      yield* play.expect(HtmlLocator.role("link", {
        name: `[${page}] Hubble Space Telescope – An Overview · p. ${page} (opens in a new tab)`,
      })).toExist();
      yield* play.expect(HtmlLocator.role("link", { name: `[${page}]` })).toHaveAttribute(
        "href", `https://www.nasa.gov/wp-content/uploads/2015/02/hst_overview_fact_sheet.pdf#page=${page}`,
      );
    }
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("stops the reply and keeps what the agent did", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answering"), {});
    yield* play.expect(button("Send")).toBeAbsent();
    yield* TestClock.adjust("2 seconds");
    yield* play.expect(Locator.text("Compacting context…")).toExist();
    yield* play.expect(button("8% context")).toExist();
    yield* TestClock.adjust("2 seconds");
    yield* play.expect(Locator.text("Compacting context…")).toBeAbsent();
    yield* play.click(button("Stop"));
    yield* play.expect(Locator.text("Stopped pnpm build")).toExist();
    yield* play.expect(Locator.text("You stopped this reply.")).toExist();
    yield* play.expect(button("Send")).toExist();
    // The task didn't finish, so its next step isn't offered.
    yield* play.expect(button("Add a test so it doesn't break again")).toBeAbsent();
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.text("Ran rg -n publishedAt app lib")).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("tries a failed reply again", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Failed"), {});
    yield* play.expect(HtmlLocator.role("alert")).toExist();
    yield* play.expect(button("Retry")).toBeAbsent();
    yield* play.click(button("Try again"));
    yield* play.expect(HtmlLocator.role("alert")).toBeAbsent();
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.text("All four pass.")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("opens another chat from the sidebar", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Long chat"), {});
    const thread = HtmlLocator.role("log");
    yield* play.expect(button("Dark mode settings")).toHaveAttribute("aria-current", "true");
    yield* play.click(button("Unused dependencies"));
    yield* play.expect(button("Unused dependencies")).toHaveAttribute("aria-current", "true");
    yield* play.expect(HtmlLocator.role("heading", { name: "Unused dependencies" })).toExist();
    yield* play.expect(Locator.inside(thread, Locator.text("Removed all three, and the build still passes."))).toExist();
    yield* play.expect(Locator.inside(thread, Locator.text("Run the build before I ship it"))).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("renames the open chat from its header and archives it", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answered"), {});
    yield* play.click(button("Chat menu"));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Rename" }));
    const title = Locator.inside(HtmlLocator.role("heading"), HtmlLocator.role("textbox", { name: "Chat title" }));
    yield* play.focus(title);
    yield* play.type(title, "Cleanup");
    yield* play.press("Enter");
    yield* play.expect(button("Cleanup")).toHaveAttribute("aria-current", "true");
    yield* play.click(button("Chat menu"));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Archive" }));
    yield* play.expect(button("Chat menu")).toBeAbsent();
    yield* play.expect(button("Archived chats")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("keeps a renamed chat and its messages through archive and restore", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answered"), {});
    yield* play.click(button("Actions for Unused dependencies"));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Rename" }));
    const title = HtmlLocator.role("textbox", { name: "Chat title" });
    yield* play.focus(title);
    yield* play.type(title, "Cleanup");
    yield* play.press("Enter");
    yield* play.expect(HtmlLocator.role("heading", { name: "Cleanup" })).toExist();

    yield* play.click(button("Actions for Cleanup"));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Archive" }));
    yield* play.expect(button("Cleanup")).toBeAbsent();
    yield* play.expect(Locator.text("What should we build?")).toExist();
    yield* play.click(button("Archived chats"));
    yield* play.click(button("Actions for Cleanup"));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Unarchive" }));
    yield* play.expect(button("Archived chats")).toBeAbsent();
    yield* play.click(button("Cleanup"));
    yield* play.expect(Locator.text("Find unused dependencies")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("asks before deleting and ignores later reply frames", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answering"), {});
    for (const choice of ["Cancel", "Delete"]) {
      yield* play.click(button("Actions for Build failure"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
      yield* play.click(button(choice));
    }
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(button("Build failure")).toBeAbsent();
    yield* play.expect(Locator.text("What should we build?")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("moves a chat to the top only after sending a message", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Long chat"), {});
    yield* play.click(button("Unused dependencies"));
    expect(play.root.model()).toHaveProperty("chats.0.title", "Dark mode settings");
    yield* play.type(HtmlLocator.role("textbox", { name: "Message" }), "What changed?");
    yield* play.click(button("Send"));
    expect(play.root.model()).toHaveProperty("chats.0.title", "Unused dependencies");
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("goes on with a reply while another chat is open", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Answering"), {});
    const answering = HtmlLocator.role("status", { name: "Answering" });
    yield* play.expect(answering).toExist();
    yield* play.click(button("Signup form tests"));
    yield* play.expect(button("Send")).toExist();
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(answering).toBeAbsent();
    yield* play.click(button("Build failure"));
    yield* play.expect(Locator.text("The build failed on a renamed field.", { exact: false })).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("starts a new chat on top of the others", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(example("screens/ai-chat: Long chat"), {});
    yield* play.click(button("New chat"));
    yield* play.expect(Locator.text("What should we build?")).toExist();
    yield* play.type(HtmlLocator.role("textbox", { name: "Message" }), "Rename the button component");
    yield* play.click(button("Send"));
    yield* play.expect(button("Rename the button component")).toHaveAttribute("aria-current", "true");
    // New chat, the five chats there were, and this one.
    yield* play.expect(HtmlLocator.role("listitem")).toHaveCount(7);
    yield* TestClock.adjust("10 seconds");
    yield* play.expect(Locator.text("This demo only plays the suggested tasks.", { exact: false })).toExist();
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
