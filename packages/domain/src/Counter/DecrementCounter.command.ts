import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { Session } from "../Session.middleware.ts";
import { CounterId } from "./Counter.id.ts";

export class CounterDecremented extends Domain.Event("CounterDecremented", {
  countAfter: Schema.Int,
}) {}

export class AlreadyZero extends Domain.Rejection("AlreadyZero") {}

export class DecrementCounter extends Domain.Command(
  "DecrementCounter",
  {
    middleware: [Session],
    input: { counterId: CounterId },
    events: [CounterDecremented],
    rejects: [AlreadyZero],
    reply: { count: Schema.Int },
  },
  { description: "Take one from a counter. Refused at zero." },
) {}
