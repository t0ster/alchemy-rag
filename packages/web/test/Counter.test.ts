import * as Domain from "@alchemy.run/domain";
import { it } from "@effect/vitest";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { CounterTotalLive } from "@lad2/domain/Counter/CounterTotal.view";
import { Lad2 } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session, Unauthorized } from "@lad2/domain/Session.middleware";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { Language } from "#language/components/Language";
import { CounterPageNoDeps } from "#pages/Counter";
import { Lad2UI } from "#Lad2UI";

const counterId = CounterId.make("c-1");
const add = HtmlLocator.role("button", { name: "Add one" });
const take = HtmlLocator.role("button", { name: "Take one" });
const count = HtmlLocator.role("status", { name: "Count" });
const alert = HtmlLocator.role("alert");

const Client = Lad2Api.layerClientInProcess.pipe(
  Layer.provide(Lad2.layer(CounterTotalLive).pipe(Layer.provide(Domain.InMemory))),
  // Lets everyone in: the server package tests the lock.
  Layer.provide(Layer.succeed(Session, (effect) => effect)),
);
const App = CounterPageNoDeps.pipe(
  Component.provide([
    { provider: Language, props: (_: { readonly counterId: CounterId }) => ({ initial: "en" as const }) },
    Lad2UI.layer.pipe(Layer.provideMerge(Client)),
  ]),
);

it.effect("counts up and down against the real model, and stops at zero", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(App, { counterId });
    yield* play.expect(count).toHaveText("0");
    yield* play.expect(take).toBeDisabled();
    yield* play.click(add);
    yield* play.click(add);
    yield* play.expect(count).toHaveText("2");
    yield* play.click(take);
    yield* play.click(take);
    yield* play.expect(count).toHaveText("0");
    yield* play.expect(take).toBeDisabled();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("retries an unknown outcome with the same command id", () =>
  Effect.gen(function* () {
    const s = yield* HtmlScene.make(CounterPageNoDeps, { counterId });
    s.shared(Language, "en")
      .loaded("total", { state: Option.some({ count: 0 }), cursor: 0 })
      .click(add)
      .fail(Lad2UI.IncrementCounter, { _tag: "Unknown", commandId: "cmd-1" })
      .expect(alert)
      .toHaveText("Couldn't confirm that change.")
      .click(HtmlLocator.role("button", { name: "Try again" }))
      .expectExact(Lad2UI.IncrementCounter.make({ input: { counterId }, commandId: "cmd-1" }))
      .resolve(Lad2UI.IncrementCounter, {
        commandId: "cmd-1",
        reply: { count: 1 },
        receipt: { stream: "Counter/c-1", version: 1 },
        commits: [],
      })
      .expect(alert)
      .toBeAbsent();
  }),
);

it.effect("if you're no longer logged in, a change says so", () =>
  Effect.gen(function* () {
    const s = yield* HtmlScene.make(CounterPageNoDeps, { counterId });
    s.shared(Language, "en")
      .loaded("total", { state: Option.some({ count: 0 }), cursor: 0 })
      .click(add)
      .fail(Lad2UI.IncrementCounter, { _tag: "Denied", commandId: "cmd-1", error: new Unauthorized() })
      .expect(alert)
      .toHaveText("You're logged out. Reload to log in again.");
  }),
);
