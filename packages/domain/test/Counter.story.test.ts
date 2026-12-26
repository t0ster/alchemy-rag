import { Story } from "@alchemy.run/domain/Story";
import { it } from "@effect/vitest";
import { Counter } from "../src/Counter/Counter.aggregate.ts";
import { CounterTotal, CounterTotalLive } from "../src/Counter/CounterTotal.view.ts";
import {
  AlreadyZero,
  CounterDecremented,
  DecrementCounter,
} from "../src/Counter/DecrementCounter.command.ts";
import { CounterIncremented, IncrementCounter } from "../src/Counter/IncrementCounter.command.ts";
import { Lad2 } from "../src/Lad2.model.ts";

const story = Story.make(Lad2, { layer: CounterTotalLive });
const counter = Counter.ref("c-1");

it.effect("increments, and the view follows", () =>
  story(
    Story.when(new IncrementCounter({ counterId: counter.id })),
    Story.then(counter, new CounterIncremented({ countAfter: 1 })),
    Story.replied({ count: 1 }),
    Story.view(CounterTotal, counter, { count: 1 }),
  ),
);

it.effect("decrements, and the view follows", () =>
  story(
    Story.given(counter, new CounterIncremented({ countAfter: 1 })),
    Story.when(new DecrementCounter({ counterId: counter.id })),
    Story.then(counter, new CounterDecremented({ countAfter: 0 })),
    Story.replied({ count: 0 }),
    Story.view(CounterTotal, counter, { count: 0 }),
  ),
);

it.effect("refuses to go below zero", () =>
  story(
    Story.when(new DecrementCounter({ counterId: counter.id })),
    Story.rejected(new AlreadyZero()),
  ),
);
