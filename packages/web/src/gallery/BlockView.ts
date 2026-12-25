import { Schema } from "effect";
import { Head } from "effect/ui";
import { Html } from "effect/ui/html";
import { slug } from "./demo.ts";
import { screens } from "./screens.ts";

/** One state of a block on a page of its own, which the gallery frames. */
export const BlockView = Html.component({
  name: "BlockView",
  props: Schema.Struct({ name: Schema.String, state: Schema.String }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: ({ props }) => [Head.title(props.name)],
  view: (h) => {
    const { name, state } = h.props;
    const example = screens.find(([key]) => key === name)?.[1].examples.find((one) => slug(one.name) === state);
    return h.div.class("contents").children(
      example === undefined
        ? h.p.class("flex min-h-svh items-center justify-center text-sm text-muted-foreground").children("There is no such block or state.")
        : example.demo(h, {}),
    );
  },
});
