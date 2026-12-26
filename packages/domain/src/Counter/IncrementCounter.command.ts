import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { Session } from "../Session.middleware.ts";
import { CounterId } from "./Counter.id.ts";

export class CounterIncremented extends Domain.Event("CounterIncremented", {
  countAfter: Schema.Int,
}) {}

export class IncrementCounter extends Domain.Command(
  "IncrementCounter",
  {
    middleware: [Session],
    input: { counterId: CounterId },
    events: [CounterIncremented],
    rejects: [],
    reply: { count: Schema.Int },
  },
  { description: "Add one to a counter." },
) {}
