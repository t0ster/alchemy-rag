import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { Markdown } from "#components/ui/lib/markdown";

const page = (text: string) =>
  Html.component({ name: "MarkdownPage", model: Schema.Null, message: Schema.Never }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => Markdown(h, { text }),
  });

const play = (text: string) => HtmlPlay.make(page(text), {});

it.effect("shows a bold word before its end has arrived", () =>
  Effect.gen(function* () {
    const s = yield* play("Compiled in **4.2");
    yield* s.expect(Locator.text("4.2")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("keeps a link that opens a page and drops one that runs a script", () =>
  Effect.gen(function* () {
    const s = yield* play("[docs](https://effect.website) [bad](javascript:alert(1))");
    yield* s.expect(HtmlLocator.role("link", { name: "docs" })).toExist();
    yield* s.expect(HtmlLocator.role("link", { name: "bad" })).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("shows HTML in a reply as text", () =>
  Effect.gen(function* () {
    const s = yield* play("a `<ModeToggle />` and <b>raw</b>");
    yield* s.expect(Locator.text("<ModeToggle />")).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);


const twoBlocks = "```bash\npnpm build\n```\n\n```bash\npnpm test\n```";

it.effect("shows two code blocks of one text", () =>
  Effect.gen(function* () {
    const s = yield* play(twoBlocks);
    yield* s.expect(HtmlLocator.role("button", { name: "Copy" })).toHaveCount(2);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

const thread = (texts: ReadonlyArray<string>) =>
  Html.component({ name: "MarkdownThread", model: Schema.Null, message: Schema.Never }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => h.div.children(texts.map((text, index) => Markdown(h, { text, id: `reply-${index}` }))),
  });

it.effect("shows the same code block in two texts of one view", () =>
  Effect.gen(function* () {
    const s = yield* HtmlPlay.make(thread([twoBlocks, twoBlocks]), {});
    yield* s.expect(HtmlLocator.role("button", { name: "Copy" })).toHaveCount(4);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
