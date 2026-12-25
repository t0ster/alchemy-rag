import { Schema } from "effect";
import { Head } from "effect/ui";
import { Html } from "effect/ui/html";
import { slug } from "./demo.ts";
import { viewed } from "./viewed.ts";

/** One state of a screen or block on a page of its own, which the gallery frames. */
export const FullSize = Html.component({
  name: "FullSize",
  props: Schema.Struct({
    section: Schema.Literals(["screens", "blocks"]),
    name: Schema.String,
    step: Schema.optional(Schema.String),
    state: Schema.String,
  }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: ({ props }) => [Head.title(viewed[props.section].entries.find(([key]) => key === props.name)?.[1].title ?? "Not found")],
  view: (h) => {
    const { name, section, state, step } = h.props;
    const example = viewed[section].entries
      .find(([key]) => key === name)?.[1]
      .examples.find((one) => slug(one.name) === state && (one.step && slug(one.step)) === step);
    return h.div.class("contents").children(
      example === undefined
        ? h.p.class("flex min-h-svh items-center justify-center text-sm text-muted-foreground").children("There is no such screen or state.")
        : example.demo(h, {}),
    );
  },
});
