import { Story } from "@alchemy.run/domain/Story";
import * as Verify from "@alchemy.run/domain/Verify";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { CounterTotalLive } from "../src/Counter/CounterTotal.view.ts";
import { Lad2 } from "../src/Lad2.model.ts";
import { Lad2Api } from "../src/Lad2Api.api.ts";

const story = Story.make(Lad2, { layer: CounterTotalLive });

it.effect(
  "every rule is proved",
  () =>
    Verify.model(Lad2, { apis: [Lad2Api], story, require: { proved: ["Counter.NeverNegative"] } }).pipe(
      Effect.provide(NodeServices.layer),
    ),
  120_000,
);
