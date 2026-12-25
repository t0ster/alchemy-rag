import { Effect, Schema } from "effect";
import { Command, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";

const DemoMessage = UiSchema.TaggedEnum({ Patched: { patch: Schema.Any, later: Schema.optional(Schema.Any) } });
export type DemoMessage = typeof DemoMessage.Type;

/** Builds the message that merges `patch` into the demo's model, and `later` a second after it, as a server's answer. */
export type Set<Model> = (patch: Partial<Model>, later?: Partial<Model>) => DemoMessage;

const Answer = Command.make("Answer", { args: { patch: Schema.Any } }, ({ patch }) =>
  Effect.as(Effect.sleep("1200 millis"), DemoMessage.Patched({ patch })),
);

/**
 * A small stateful component for the gallery. Its one message patches the
 * model, so a demo is its first state and its view. An app names its messages.
 */
export const demo = <Model extends object>(
  name: string,
  initial: Model,
  view: (h: Html.H<DemoMessage>, model: Model, set: Set<Model>) => View.Content<DemoMessage, never>,
) =>
  Html.component({
    name: `${name}Demo`,
    model: Schema.Struct({ state: Schema.Any }),
    message: DemoMessage,
  }).make({
    init: () => ({ state: initial }),
    update: {
      Patched: ($, { later, patch }) => {
        const next = $.evolve({ state: { ...$.model.state, ...patch } });
        return later === undefined ? next : next.run(Answer.make({ patch: later }));
      },
    },
    view: (h, model) =>
      view(h as unknown as Html.H<DemoMessage>, model.state as Model, (patch, later) => DemoMessage.Patched({ patch, later })),
  });

export type Demo = ReturnType<typeof demo>;

/** An example's name in a URL. */
export const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");

export interface Entry {
  readonly title: string;
  readonly description: string;
  /** Of a component its examples, of a screen or block its states. */
  readonly examples: ReadonlyArray<{
    readonly name: string;
    /** Of a flow, the step this is a state of. The steps show in the order they come in. */
    readonly step?: string;
    readonly demo: Demo;
    /** Drops the frame's padding, for a demo that fills it. */
    readonly flush?: boolean;
  }>;
}
