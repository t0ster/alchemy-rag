import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card.ts";
import { Chart } from "../ui/chart.ts";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../ui/empty.ts";
import { Skeleton } from "../ui/skeleton.ts";
import { ToggleGroup, ToggleGroupItem, ToggleGroupRoot } from "../ui/toggle-group.ts";
import { SelectMenu } from "./select-menu.ts";

const ranges = [
  { value: "90d", label: "Last 3 months", days: 90 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "7d", label: "Last 7 days", days: 7 },
];

/** Both series in the text's color, told apart by their place in the stack. */
export const visitorsConfig = {
  desktop: { label: "Desktop", color: "var(--primary)" },
  mobile: { label: "Mobile", color: "var(--primary)" },
};

const dayOf = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const VisitorsMessage = UiSchema.TaggedEnum({
  PickedRange: { range: Schema.String },
  OpenedMenu: { open: Schema.Boolean },
});

/** Visitors a day, over a range that the reader picks. */
export const VisitorsChart = Html.component({
  name: "VisitorsChart",
  props: Schema.Struct({
    /** By date, the oldest first. `undefined` until they have loaded. */
    data: Schema.UndefinedOr(
      Schema.Array(Schema.Struct({ date: Schema.String, desktop: Schema.Number, mobile: Schema.Number })),
    ),
    /** Starts with the last week, which is what fits. */
    isMobile: Schema.Boolean,
  }),
  model: Schema.Struct({ range: Schema.NullOr(Schema.String), open: Schema.Boolean }),
  message: VisitorsMessage,
}).make({
  init: () => ({ range: null, open: false }),
  update: {
    PickedRange: ($, { range }) => $.evolve({ range }),
    OpenedMenu: ($, { open }) => $.evolve({ open }),
  },
  view: (h, model) => {
    const { data, isMobile } = h.props;
    const range = ranges.find(({ value }) => value === (model.range ?? (isMobile ? "7d" : "90d"))) ?? ranges[0]!;
    // The range counts back from the last day that there is.
    const from = Date.parse(data?.at(-1)?.date ?? "") - range.days * 86_400_000;
    const shown = data?.filter(({ date }) => Date.parse(date) >= from);
    const lower = `${range.label[0]!.toLowerCase()}${range.label.slice(1)}`;
    return Card(h, { class: "@container/card" }).children(
      CardHeader(h).children(
        CardTitle(h).children("Total Visitors"),
        CardDescription(h).children(
          h.span.class("hidden @[540px]/card:block").children(`Total for the ${lower}`),
          h.span.class("@[540px]/card:hidden").children(range.label),
        ),
        CardAction(h).children(
          ToggleGroup(h, {
            props: { value: [range.value], items: ranges.map(({ value }) => ({ value })) },
            onEmit: ({ value }) => VisitorsMessage.PickedRange({ range: value[0] ?? "90d" }),
            view: (group) =>
              ToggleGroupRoot(h, group, {
                variant: "outline",
                class: "hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex",
              }).attr("aria-label", "Range").children(
                ranges.map(({ label, value }) => ToggleGroupItem(h, group, { value, variant: "outline" }).children(label)),
              ),
          }),
          SelectMenu(h, {
            id: "visitors-range",
            label: "Range",
            class: "flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden",
            contentClass: "rounded-xl",
            itemClass: "rounded-lg",
            size: "sm",
            options: ranges,
            value: range.value,
            onPick: (range) => VisitorsMessage.PickedRange({ range }),
            open: model.open,
            onOpen: (open) => VisitorsMessage.OpenedMenu({ open }),
          }),
        ),
      ),
      CardContent(h, { class: "px-2 pt-4 sm:px-6 sm:pt-6" }).children(
        shown === undefined
          ? Skeleton(h, { class: "h-[250px] w-full" })
          : shown.length === 0
            ? Empty(h, { class: "h-[250px]" }).children(
                EmptyHeader(h).children(
                  EmptyTitle(h).children("No visitors yet"),
                  EmptyDescription(h).children("They show up here after the first visit."),
                ),
              )
            : Chart(h, {
                props: {
                  label: `Visitors a day, ${lower}`,
                  type: "area",
                  config: visitorsConfig,
                  data: shown.map(({ date, desktop, mobile }) => ({ day: dayOf(date), desktop, mobile })),
                  category: "day",
                  series: ["mobile", "desktop"],
                  stacked: true,
                  gradient: true,
                  fillOpacity: 0.65,
                  tickLength: 6,
                  tickWidth: 72,
                  class: "aspect-auto h-[250px]",
                },
              }),
      ),
    );
  },
});
