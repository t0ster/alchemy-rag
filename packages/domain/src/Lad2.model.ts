import * as Domain from "@alchemy.run/domain";
import { Counter } from "./Counter/Counter.aggregate.ts";
import { CounterTotal } from "./Counter/CounterTotal.view.ts";

export class Lad2 extends Domain.Model("Lad2", {
  aggregates: [Counter],
  views: [CounterTotal],
}) {}
