import { Schema } from "effect";
import { Route } from "effect/ui";

export const AppRoute = Route.union({
  /** `?counter=name` opens another counter. */
  Counter: Route.make("/", { search: { counter: Schema.optional(Schema.String) } }),
  Gallery: Route.make("/ui"),
  Screens: Route.make("/ui/screens"),
  Screen: Route.make("/ui/screens/:name", { params: { name: Schema.String } }),
  /** A screen in one of its states, with nothing around it. */
  ScreenFullSize: Route.make("/screens/:name/:state", { params: { name: Schema.String, state: Schema.String } }),
  /** The same, for a screen that is a flow of steps. */
  StepFullSize: Route.make("/screens/:name/:step/:state", {
    params: { name: Schema.String, step: Schema.String, state: Schema.String },
  }),
  Blocks: Route.make("/ui/blocks"),
  Block: Route.make("/ui/blocks/:name", { params: { name: Schema.String } }),
  BlockFullSize: Route.make("/blocks/:name/:state", { params: { name: Schema.String, state: Schema.String } }),
  AiElements: Route.make("/ui/ai"),
  AiElement: Route.make("/ui/ai/:name", { params: { name: Schema.String } }),
  Component: Route.make("/ui/:name", { params: { name: Schema.String } }),
  NotFound: Route.make("/*"),
});
