import * as Verify from "@alchemy.run/domain/Verify";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { CurrentUser } from "../src/CurrentUser.context.ts";
import { Lad2 } from "../src/Lad2.model.ts";
import { Lad2Api } from "../src/Lad2Api.api.ts";
import { AssistantIdle, Handlers } from "./Lad2.ts";

it.effect(
  "every rule is proved",
  () =>
    Effect.gen(function* () {
      const report = yield* Verify.report(Lad2, {
        apis: [Lad2Api],
        real: { layer: Handlers.pipe(Layer.provide(AssistantIdle)) },
        // Every command is sent by someone logged in: try each as Ann and as Bob.
        contexts: [[CurrentUser, { userId: "ann" }, { userId: "bob" }]],
        require: { proved: ["Counter.NeverNegative", "Chat.StartsOnce"] },
      });
      // The engine reads a policy's code only in the files the model imports, and ChatWork's is apart,
      // so the page never loads the assistant: the engine leaves ChatWork out. That costs the rules
      // nothing, since ChatWork sends the model no command; ChatWork.test.ts tests it.
      // Anything else left undone, or a rule not proved, fails here.
      expect(report.undone, Verify.render(report)).toEqual([
        expect.stringMatching(/^not run: ChatWork is left out: .*\/Lad2\.model\.ts has no ChatWork\.toLayer\(\.\.\.\)$/),
      ]);
      expect(report.rules.filter((rule) => rule.standing === "broken")).toEqual([]);
    }).pipe(Effect.provide(NodeServices.layer)),
  120_000,
);
