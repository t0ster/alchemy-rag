import { Schema } from "effect";
import { Route } from "effect/ui";

export const AppRoute = Route.union({
  /** `?counter=name` opens another counter. */
  Counter: Route.make("/", { search: { counter: Schema.optional(Schema.String) } }),
  Gallery: Route.make("/ui"),
  Blocks: Route.make("/ui/blocks"),
  Block: Route.make("/ui/blocks/:name", { params: { name: Schema.String } }),
  /** A block in one of its states, with nothing around it. */
  View: Route.make("/view/:name/:state", { params: { name: Schema.String, state: Schema.String } }),
  AiElements: Route.make("/ui/ai"),
  AiElement: Route.make("/ui/ai/:name", { params: { name: Schema.String } }),
  Component: Route.make("/ui/:name", { params: { name: Schema.String } }),
  NotFound: Route.make("/*"),
});
