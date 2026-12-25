import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { Markdown } from "../src/components/markdown.ts";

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

