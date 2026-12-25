import { Effect, Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Fullscreen, Monitor, RotateCw, Smartphone, Tablet } from "lucide";
import { Icon } from "../lib/ui.ts";
import { AppRoute } from "../routes.ts";
import { Button, ButtonLink } from "../components/ui/button.ts";
import { ToggleGroup, ToggleGroupItem, ToggleGroupRoot } from "../components/ui/toggle-group.ts";
import { slug } from "./demo.ts";
import { screens } from "./screens.ts";

const devices = {
  desktop: { title: "Desktop", icon: Monitor, width: 1280, height: 800 },
  tablet: { title: "Tablet", icon: Tablet, width: 768, height: 1024 },
  phone: { title: "Phone", icon: Smartphone, width: 390, height: 844 },
};
const Device = Schema.Literals(["desktop", "tablet", "phone"]);

const ViewerMessage = UiSchema.TaggedEnum({
  PickedState: { state: Schema.String },
  PickedDevice: { device: Device },
  ClickedReload: {},
});

const ReadDevice = Mount.make("ReadDevice", {}, () =>
  Effect.sync((): typeof Device.Type => (matchMedia("(max-width: 767px)").matches ? "phone" : "desktop")),
);

/** A block at the size of a device, in each of its states. */
export const BlockViewer = Html.component({
  name: "BlockViewer",
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({
    state: Schema.NullOr(Schema.String),
    device: Device,
    reloads: Schema.Number,
  }),
  message: ViewerMessage,
}).make({
  init: () => ({ state: null, device: "desktop" as const, reloads: 0 }),
  update: {
    PickedState: ($, { state }) => $.evolve({ state }),
    PickedDevice: ($, { device }) => $.evolve({ device }),
    ClickedReload: ($) => $.evolve({ reloads: $.model.reloads + 1 }),
  },
  view: (h, model) => {
    const { name } = h.props;
    const entry = screens.find(([key]) => key === name)?.[1];
    if (entry === undefined) return h.div;
    const states = entry.examples.map((example) => ({ value: slug(example.name), title: example.name }));
    const state = model.state ?? states[0]!.value;
    const href = AppRoute.View.href({ params: { name, state } });
    const { height, width } = devices[model.device];

    return h.section.attr("aria-label", entry.title).class("flex min-w-0 flex-col gap-3").children(
      h.div.children(
        h.h2.class("text-lg font-semibold tracking-tight").children(
          h.a.attr("href", AppRoute.Block.href({ params: { name } })).class("hover:underline").children(entry.title),
        ),
        h.p.class("text-sm text-muted-foreground").children(entry.description),
      ),
      h.div.class("flex flex-wrap items-center gap-2").children(
        states.length > 1 && ToggleGroup(h, {
          key: "state",
          props: { value: [state], items: states.map(({ value }) => ({ value })) },
          onEmit: ({ value }) => (value[0] === undefined ? undefined : ViewerMessage.PickedState({ state: value[0] })),
          view: (group) =>
            ToggleGroupRoot(h, group, { size: "sm", spacing: 1, class: "flex-wrap" }).attr("aria-label", "State").children(
              states.map(({ title, value }) => ToggleGroupItem(h, group, { value, size: "sm", spacing: 1 }).children(title)),
            ),
        }),
        h.div.class("flex items-center gap-1 sm:ml-auto").children(
          ToggleGroup(h, {
            key: "device",
            props: { value: [model.device], items: Object.keys(devices).map((value) => ({ value })) },
            onEmit: ({ value }) =>
              value[0] === undefined ? undefined : ViewerMessage.PickedDevice({ device: value[0] as typeof Device.Type }),
            view: (group) =>
              ToggleGroupRoot(h, group, { size: "sm", spacing: 1 })
                .attr("aria-label", "Device")
                .onMount(ReadDevice().pipe(Mount.map((device) => ViewerMessage.PickedDevice({ device }))))
                .children(
                  Object.entries(devices).map(([value, { icon, title, width }]) =>
                    ToggleGroupItem(h, group, { value, size: "sm", spacing: 1 })
                      .attrs({ "aria-label": title, title: `${title}, ${width}px` })
                      .children(Icon(h, icon)),
                  ),
                ),
          }),
          ButtonLink(h, { variant: "ghost", size: "icon-sm" })
            .attrs({ href, target: "_blank", "aria-label": "Open in a new tab", title: "Open in a new tab" })
            .children(Icon(h, Fullscreen)),
          Button(h, { variant: "ghost", size: "icon-sm", onPress: ViewerMessage.ClickedReload() })
            .attrs({ "aria-label": "Start again", title: "Start again" })
            .children(Icon(h, RotateCw)),
        ),
      ),
      h.div
        .class("rounded-xl bg-muted/40 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:20px_20px] p-2 sm:p-4")
        .children(
          // The page keeps the device's width and shrinks to the room there is.
          h.div
            .class("@container relative mx-auto w-full overflow-hidden rounded-lg bg-background shadow-sm ring-1 ring-border")
            .style({ maxWidth: `${width}px`, aspectRatio: `${width} / ${height}` })
            .children(
              h.iframe
                .key(`${href}#${model.reloads}`)
                .attrs({ src: href, title: `${entry.title}: ${state}`, loading: "lazy" })
                .class("absolute top-0 left-0 origin-top-left border-0")
                .style({
                  width: `${width}px`,
                  height: `${height}px`,
                  transform: `scale(min(1, tan(atan2(100cqw, ${width}px))))`,
                }),
            ),
        ),
    );
  },
});
