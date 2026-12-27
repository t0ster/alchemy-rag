import { Story } from "@alchemy.run/domain/Story";
import { it } from "@effect/vitest";
import { Counter } from "../src/Counter/Counter.aggregate.ts";
import { CounterTotal } from "../src/Counter/CounterTotal.view.ts";
import {
  AlreadyZero,
  CounterDecremented,
  DecrementCounter,
} from "../src/Counter/DecrementCounter.command.ts";
import { CounterIncremented, IncrementCounter } from "../src/Counter/IncrementCounter.command.ts";
import { CurrentUser } from "../src/CurrentUser.context.ts";
import { UserId } from "../src/User.id.ts";
import { story } from "./Lad2.ts";

const counter = Counter.ref("c-1");
// Every command needs a login. The counters are shared, so who sends one changes nothing.
const asAnn = Story.provide(CurrentUser, { userId: UserId.make("ann") });

it.effect("increments, and the view follows", () =>
  story(
    asAnn,
    Story.when(new IncrementCounter({ counterId: counter.id })),
    Story.then(counter, new CounterIncremented({ countAfter: 1 })),
    Story.replied({ count: 1 }),
    Story.view(CounterTotal, counter, { count: 1 }),
  ),
);

it.effect("decrements, and the view follows", () =>
  story(
    asAnn,
    Story.given(counter, new CounterIncremented({ countAfter: 1 })),
    Story.when(new DecrementCounter({ counterId: counter.id })),
    Story.then(counter, new CounterDecremented({ countAfter: 0 })),
    Story.replied({ count: 0 }),
    Story.view(CounterTotal, counter, { count: 0 }),
  ),
);

it.effect("refuses to go below zero", () =>
  story(
    asAnn,
    Story.when(new DecrementCounter({ counterId: counter.id })),
    Story.rejected(new AlreadyZero()),
  ),
);
