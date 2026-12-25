import { scaleBand, scaleLinear } from "d3-scale";
import {
  arc,
  area,
  curveLinear,
  curveLinearClosed,
  curveNatural,
  curveStep,
  line,
  lineRadial,
  pie,
  stack,
} from "d3-shape";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { cn, type Styled } from "../../lib/ui.ts";

const Theme = Schema.Struct({ light: Schema.String, dark: Schema.String });

/** What each series is called and its colour, as shadcn's `ChartConfig`. */
export const ChartConfig = Schema.Record(
  Schema.String,
  Schema.Struct({
    label: Schema.optional(Schema.String),
    color: Schema.optional(Schema.String),
    theme: Schema.optional(Theme),
  }),
);
export type ChartConfig = typeof ChartConfig.Type;

/** Sets `--color-<key>` for each series, and shadcn's rules for the marks inside. */
export const ChartContainer = <M>(h: Html.H<M>, options: Styled & { readonly config: ChartConfig }) =>
  h.div
    .attr("data-slot", "chart")
    .class(cn("flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden", options.class))
    .style(
      Object.fromEntries(
        Object.entries(options.config).flatMap(([key, { color, theme }]) => {
          const value = theme === undefined ? color : `light-dark(${theme.light}, ${theme.dark})`;
          return value === undefined ? [] : [[`--color-${key}`, value]];
        }),
      ),
    );

export interface ChartItem {
  readonly key: string;
  readonly value: string | number;
  readonly color: string;
}

export const ChartTooltipContent = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly config: ChartConfig;
    readonly items: ReadonlyArray<ChartItem>;
    readonly label?: string | undefined;
    readonly indicator?: "line" | "dot" | "dashed" | undefined;
    readonly hideLabel?: boolean | undefined;
    readonly hideIndicator?: boolean | undefined;
  },
) => {
  const { config, indicator = "dot", items } = options;
  const nestLabel = items.length === 1 && indicator !== "dot";
  const label =
    !options.hideLabel &&
    options.label !== undefined &&
    h.div.class("font-medium").children(config[options.label]?.label ?? options.label);
  return h.div.class(cn("grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl", options.class)).children(
    !nestLabel && label,
    h.div.class("grid gap-1.5").children(
      items.map((item) =>
        h.div
          .key(item.key)
          .class(cn("flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground", indicator === "dot" && "items-center"))
          .children(
            !options.hideIndicator &&
              h.div
                .class(
                  cn(
                    "shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)",
                    indicator === "dot" && "h-2.5 w-2.5",
                    indicator === "line" && "w-1",
                    indicator === "dashed" && "w-0 border-[1.5px] border-dashed bg-transparent",
                    nestLabel && indicator === "dashed" && "my-0.5",
                  ),
                )
                .style({ "--color-bg": item.color, "--color-border": item.color }),
            h.div.class(cn("flex flex-1 justify-between leading-none", nestLabel ? "items-end" : "items-center")).children(
              h.div.class("grid gap-1.5").children(
                nestLabel && label,
                h.span.class("text-muted-foreground").children(config[item.key]?.label ?? item.key),
              ),
              h.span
                .class("font-mono font-medium text-foreground tabular-nums")
                .children(typeof item.value === "number" ? item.value.toLocaleString("en-US") : item.value),
            ),
          ),
      ),
    ),
  );
};

export const ChartLegendContent = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly config: ChartConfig;
    readonly keys: ReadonlyArray<string>;
    readonly verticalAlign?: "top" | "bottom";
  },
) =>
  h.div.class(cn("flex items-center justify-center gap-4", options.verticalAlign === "top" ? "pb-3" : "pt-3", options.class)).children(
    options.keys.map((key) =>
      h.div
        .key(key)
        .class("flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground")
        .children(
          h.div.class("h-2 w-2 shrink-0 rounded-[2px]").style({ backgroundColor: `var(--color-${key})` }),
          options.config[key]?.label ?? key,
        ),
    ),
  );

const Datum = Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]));
type Datum = typeof Datum.Type;

export const ChartProps = Schema.Struct({
  /** Names the drawing for a screen reader. */
  label: Schema.String,
  type: Schema.Literals(["area", "bar", "line", "pie", "radar", "radial"]),
  config: ChartConfig,
  data: Schema.Array(Datum),
  /** The key of each datum's name: a month, a browser. */
  category: Schema.String,
  /** The keys of the values. A pie and a radial chart draw the first. */
  series: Schema.Array(Schema.String),
  stacked: Schema.optional(Schema.Boolean),
  /** Bars that run to the right. */
  horizontal: Schema.optional(Schema.Boolean),
  curve: Schema.optional(Schema.Literals(["natural", "linear", "step"])),
  gradient: Schema.optional(Schema.Boolean),
  dots: Schema.optional(Schema.Boolean),
  donut: Schema.optional(Schema.Boolean),
  /** Large and small text in the middle of a donut or a radial chart. */
  center: Schema.optional(Schema.Struct({ value: Schema.String, label: Schema.String })),
  legend: Schema.optional(Schema.Boolean),
  valueAxis: Schema.optional(Schema.Boolean),
  indicator: Schema.optional(Schema.Literals(["line", "dot", "dashed"])),
  /** How opaque an area is. */
  fillOpacity: Schema.optional(Schema.Number),
  /** Leaves out the names below the marks. */
  hideAxis: Schema.optional(Schema.Boolean),
  /** The room for each name on the axis, in pixels. Names that don't fit are left out. */
  tickWidth: Schema.optional(Schema.Number),
  /** How much of a category's name the axis shows. */
  tickLength: Schema.optional(Schema.Number),
  class: Schema.optional(Schema.String),
});
export type ChartProps = typeof ChartProps.Type;

const ChartMessage = UiSchema.TaggedEnum({
  Measured: { width: Schema.Number, height: Schema.Number },
  EnteredDatum: { index: Schema.Number },
  LeftChart: {},
  PressedKey: { by: Schema.Number },
});
type ChartMessage = typeof ChartMessage.Type;

const MeasureChart = Mount.makeStream("MeasureChart", {}, (node: HTMLElement) =>
  Stream.callback<{ readonly width: number; readonly height: number }>(
    Effect.fnUntraced(function* (queue) {
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          const observer = new ResizeObserver(() =>
            Queue.offerUnsafe(queue, { width: node.clientWidth, height: node.clientHeight }),
          );
          observer.observe(node);
          return observer;
        }),
        (observer) => Effect.sync(() => observer.disconnect()),
      );
    }),
  ),
);

/** SVG attributes, whose values are strings, from numbers. */
const n = (attributes: Readonly<Record<string, number | string>>) =>
  Object.fromEntries(Object.entries(attributes).map(([name, value]) => [name, String(value)]));

const curves = { natural: curveNatural, linear: curveLinear, step: curveStep };
const valueOf = (datum: Datum, key: string) => Number(datum[key] ?? 0);
const color = (key: string) => `var(--color-${key})`;

interface Frame {
  readonly width: number;
  readonly height: number;
  readonly hovered: number | null;
}

/** Where the tooltip points, for each datum. */
interface Drawing<M> {
  readonly marks: ReadonlyArray<View.Input<M>>;
  readonly points: ReadonlyArray<readonly [x: number, y: number]>;
}

/**
 * shadcn styles Recharts, which needs React. This draws the same marks with d3
 * and gives them Recharts' class names, so `ChartContainer`'s rules apply.
 */
export const Chart = Html.component({
  name: "Chart",
  props: ChartProps,
  model: Schema.Struct({ width: Schema.Number, height: Schema.Number, hovered: Schema.NullOr(Schema.Number) }),
  message: ChartMessage,
}).make({
  init: () => ({ width: 320, height: 200, hovered: null }),
  update: {
    Measured: ($, size) => $.evolve({ width: size.width, height: size.height }),
    EnteredDatum: ($, { index }) => $.evolve({ hovered: index }),
    LeftChart: ($) => $.evolve({ hovered: null }),
    PressedKey: ($, { by }) =>
      $.evolve({
        hovered: Math.max(0, Math.min($.props.data.length - 1, ($.model.hovered ?? (by > 0 ? -1 : $.props.data.length)) + by)),
      }),
  },
  view: (h, model) => {
    const { props } = h;
    const { category, config, data, series, type } = props;
    const round = type === "pie" || type === "radial";
    const first = series[0] ?? "value";
    const drawing = (round ? drawRound : type === "radar" ? drawRadar : drawCartesian)(h, props, model);
    const datum = model.hovered === null ? undefined : data[model.hovered];
    const point = model.hovered === null ? undefined : drawing.points[model.hovered];
    const nameOf = (one: Datum) => String(one[category]);
    return ChartContainer(h, { config, class: cn("w-full flex-col", props.class) }).children(
      h.div
        .class("recharts-responsive-container relative min-h-0 w-full flex-1 outline-none")
        .attrs({ role: "img", "aria-label": props.label, tabindex: "0" })
        .on("keydown", ({ key }) =>
          key === "ArrowRight"
            ? ChartMessage.PressedKey({ by: 1 })
            : key === "ArrowLeft"
              ? ChartMessage.PressedKey({ by: -1 })
              : undefined,
        )
        .on("blur", ChartMessage.LeftChart())
        .on("pointerleave", ChartMessage.LeftChart())
        .onMount(MeasureChart().pipe(Mount.map((size) => ChartMessage.Measured(size))))
        .children(
          h.svg
            .class("recharts-surface absolute inset-0 overflow-visible")
            .attrs({
              width: String(model.width),
              height: String(model.height),
              viewBox: `0 0 ${model.width} ${model.height}`,
              "aria-hidden": "true",
            })
            .children(...drawing.marks),
          datum !== undefined &&
            point !== undefined &&
            h.div
              .class("recharts-tooltip-wrapper pointer-events-none absolute top-0 left-0 z-10 transition-transform duration-200 ease-out")
              .style({
                transform: `translate(${point[0]}px, ${point[1]}px) translate(${point[0] > model.width / 2 ? "calc(-100% - 12px)" : "12px"}, -50%)`,
              })
              .children(
                ChartTooltipContent(h, {
                  config,
                  indicator: props.indicator,
                  hideLabel: round,
                  label: nameOf(datum),
                  items: round
                    ? [{ key: nameOf(datum), value: valueOf(datum, first), color: color(nameOf(datum)) }]
                    : series.map((key) => ({ key, value: valueOf(datum, key), color: color(key) })),
                }),
              ),
        ),
      props.legend && ChartLegendContent(h, { config, keys: round ? data.map(nameOf) : series }),
    );
  },
});

const drawCartesian = (h: Html.H<ChartMessage>, props: ChartProps, frame: Frame): Drawing<ChartMessage> => {
  const { category, data, series, type } = props;
  const names = data.map((datum) => String(datum[category]));
  const horizontal = type === "bar" && props.horizontal === true;
  const box = {
    left: horizontal ? 56 : props.valueAxis ? 36 : type === "bar" ? 0 : 12,
    right: frame.width - (type === "bar" ? 0 : 12),
    top: 8,
    bottom: frame.height - (horizontal || props.hideAxis ? 4 : 28),
  };
  const layers = stack<Datum, string>()
    .keys(series)
    .value((datum, key) => valueOf(datum, key))([...data]);
  const max = props.stacked
    ? Math.max(1, ...layers.flatMap((layer) => layer.map((point) => point[1])))
    : Math.max(1, ...data.flatMap((datum) => series.map((key) => valueOf(datum, key))));
  const value = scaleLinear()
    .domain([0, max])
    .nice(4)
    .range(horizontal ? [box.left, box.right] : [box.bottom, box.top]);
  const band = scaleBand()
    .domain(names)
    .range(horizontal ? [box.top, box.bottom] : [box.left, box.right])
    .paddingInner(0.1)
    .paddingOuter(0.05);
  // A line starts at the edge. A bar sits in the middle of its band.
  const gap = names.length > 1 ? (box.right - box.left) / (names.length - 1) : 0;
  const center = (index: number) =>
    type === "bar" ? (band(names[index]!) ?? 0) + band.bandwidth() / 2 : box.left + gap * index;
  const ticks = value.ticks(4);
  const every = Math.max(1, Math.ceil((names.length * (props.tickWidth ?? 34)) / Math.max(1, box.right - box.left)));

  const grid = h.g.class("recharts-cartesian-grid").children(
    ticks.map((tick) =>
      h.line
        .class("recharts-cartesian-grid-line")
        .attrs(n(
          horizontal
            ? { x1: value(tick), x2: value(tick), y1: box.top, y2: box.bottom }
            : { x1: box.left, x2: box.right, y1: value(tick), y2: value(tick) },
        ))
        .attrs(n({ stroke: "var(--border)", "stroke-opacity": "0.5" })),
    ),
  );
  const axis = h.g.class("recharts-cartesian-axis").children(
    names.map((name, index) =>
      !props.hideAxis && index % every === 0
        ? h.g.class("recharts-cartesian-axis-tick").children(
            h.svgText
              .attrs(n(
                horizontal
                  ? { x: box.left - 10, y: center(index), "text-anchor": "end", "dominant-baseline": "central" }
                  : { x: center(index), y: box.bottom + 18, "text-anchor": "middle" },
              ))
              .children(name.slice(0, props.tickLength ?? 3)),
          )
        : undefined,
    ),
    props.valueAxis &&
      !horizontal &&
      ticks.map((tick) =>
        h.g
          .class("recharts-cartesian-axis-tick")
          .children(
            h.svgText
              .attrs(n({ x: box.left - 8, y: value(tick), "text-anchor": "end", "dominant-baseline": "central" }))
              .children(String(tick)),
          ),
      ),
  );

  const point = (layer: number, index: number): readonly [from: number, to: number] => {
    const stacked = layers[layer]?.[index];
    return props.stacked && stacked !== undefined
      ? [value(stacked[0]), value(stacked[1])]
      : [value(0), value(valueOf(data[index]!, series[layer]!))];
  };
  const indexes = data.map((_, index) => index);
  const curve = curves[props.curve ?? "natural"];

  const marks =
    type === "bar"
      ? series.flatMap((key, layer) =>
          indexes.map((index) => {
            const inner = 4;
            const wide = props.stacked
              ? band.bandwidth()
              : (band.bandwidth() - inner * (series.length - 1)) / series.length;
            const at = (band(names[index]!) ?? 0) + (props.stacked ? 0 : (wide + inner) * layer);
            const [from, to] = point(layer, index);
            const radius = Math.min(4, wide / 2);
            // Only the ends of a stack are round.
            const ends = props.stacked ? { start: layer === 0, end: layer === series.length - 1 } : { start: true, end: true };
            return h.path
              .class("recharts-rectangle")
              .attrs(n({
                d: horizontal
                  ? bar(from, at, to - from, wide, ends.start ? radius : 0, ends.end ? radius : 0, "x")
                  : bar(at, to, wide, from - to, ends.end ? radius : 0, ends.start ? radius : 0, "y"),
                fill: color(key),
              }));
          }),
        )
      : series.flatMap((key, layer) => [
          type === "area" &&
            h.path.class("recharts-curve recharts-area-area").attrs(n({
              d:
                area<number>()
                  .curve(curve)
                  .x(center)
                  .y0((index) => point(layer, index)[0])
                  .y1((index) => point(layer, index)[1])(indexes) ?? "",
              fill: props.gradient ? `url(#${h.id(`fill-${key}`)})` : color(key),
              "fill-opacity": props.fillOpacity ?? 0.4,
            })),
          h.path.class("recharts-curve recharts-line-curve").attrs(n({
            d:
              line<number>()
                .curve(curve)
                .x(center)
                .y((index) => point(layer, index)[1])(indexes) ?? "",
            fill: "none",
            stroke: color(key),
            "stroke-width": type === "line" ? "2" : "1",
          })),
          ...indexes.map(
            (index) =>
              (props.dots || frame.hovered === index) &&
              h.circle.class("recharts-dot").attrs(n({
                cx: center(index),
                cy: point(layer, index)[1],
                r: frame.hovered === index ? "4" : "3",
                fill: color(key),
              })),
          ),
        ]);

  const cursor =
    frame.hovered !== null &&
    (type === "bar"
      ? h.rect.class("recharts-rectangle recharts-tooltip-cursor").attrs(n(
          horizontal
            ? { x: box.left, width: Math.max(0, box.right - box.left), y: band(names[frame.hovered] ?? "") ?? 0, height: band.bandwidth() }
            : { x: band(names[frame.hovered] ?? "") ?? 0, width: band.bandwidth(), y: box.top, height: Math.max(0, box.bottom - box.top) },
        ))
      : h.path
          .class("recharts-curve recharts-tooltip-cursor")
          .attr("d", `M${center(frame.hovered)},${box.top}V${box.bottom}`));

  const zones = indexes.map((index) => {
    const wide = type === "bar" ? band.step() : gap || box.right - box.left;
    const from = Math.max(0, center(index) - wide / 2);
    return h.rect
      .attrs(n(
        horizontal
          ? { x: 0, y: from, width: frame.width, height: wide }
          : { x: from, y: 0, width: wide, height: Math.max(0, box.bottom) },
      ))
      .attr("fill", "transparent")
      .on("pointerenter", ChartMessage.EnteredDatum({ index }));
  });

  return {
    marks: [
      ...(props.gradient
        ? [
            h.defs.children(
              series.map((key) =>
                h.linearGradient.attrs(n({ id: h.id(`fill-${key}`), x1: "0", y1: "0", x2: "0", y2: "1" })).children(
                  h.stop.attrs(n({ offset: "5%", "stop-color": color(key), "stop-opacity": "0.8" })),
                  h.stop.attrs(n({ offset: "95%", "stop-color": color(key), "stop-opacity": "0.1" })),
                ),
              ),
            ),
          ]
        : []),
      grid,
      h.g.children(cursor),
      h.g.class("recharts-layer").children(marks),
      axis,
      h.g.children(zones),
    ],
    points: indexes.map((index) =>
      horizontal
        ? [(box.left + box.right) / 2, center(index)]
        : [center(index), Math.max(36, Math.min(...series.map((_, layer) => point(layer, index)[1])) + 16)],
    ),
  };
};

/** A bar whose far end and near end have their own radius. */
const bar = (x: number, y: number, w: number, height: number, near: number, far: number, along: "x" | "y") => {
  const h = Math.max(0, height);
  const width = Math.max(0, w);
  const [tl, tr, br, bl] = along === "x" ? [near, far, far, near] : [near, near, far, far];
  const fit = (radius: number) => Math.min(radius, h / 2, width / 2);
  const [a, b, c, d] = [fit(tl), fit(tr), fit(br), fit(bl)];
  return `M${x + a},${y}h${width - a - b}a${b},${b} 0 0 1 ${b},${b}v${h - b - c}a${c},${c} 0 0 1 ${-c},${c}h${-(width - c - d)}a${d},${d} 0 0 1 ${-d},${-d}v${-(h - a - d)}a${a},${a} 0 0 1 ${a},${-a}z`;
};

const drawRound = (h: Html.H<ChartMessage>, props: ChartProps, frame: Frame): Drawing<ChartMessage> => {
  const { category, center, data, series, type } = props;
  const key = series[0] ?? "value";
  const radius = Math.max(10, Math.min(frame.width, frame.height) / 2 - 10);
  const [cx, cy] = [frame.width / 2, frame.height / 2];
  const fill = (datum: Datum) => color(String(datum[category]));
  const text =
    center &&
    h.svgText.attrs(n({ x: "0", y: "0", "text-anchor": "middle", "dominant-baseline": "middle" })).children(
      h.tspan.class("fill-foreground text-3xl font-bold").attrs(n({ x: "0", y: "0" })).children(center.value),
      h.tspan.class("fill-muted-foreground").attrs(n({ x: "0", y: "24" })).children(center.label),
    );
  if (type === "pie") {
    const slices = pie<Datum>()
      .sort(null)
      .value((datum) => valueOf(datum, key))([...data]);
    const shape = (hovered: boolean) =>
      arc<(typeof slices)[number]>()
        .innerRadius(props.donut ? radius * 0.6 : 0)
        .outerRadius(radius + (hovered ? 6 : 0));
    return {
      marks: [
        h.g.class("recharts-pie").attr("transform", `translate(${cx},${cy})`).children(
          slices.map((slice, index) =>
            h.path
              .class("recharts-sector")
              .attrs(n({
                d: shape(frame.hovered === index)(slice) ?? "",
                fill: fill(slice.data),
                stroke: "var(--card)",
                "stroke-width": "1",
              }))
              .on("pointerenter", ChartMessage.EnteredDatum({ index })),
          ),
          text,
        ),
      ],
      points: slices.map((slice) => {
        const [x, y] = shape(false).centroid(slice);
        return [cx + x, cy + y];
      }),
    };
  }
  const inner = radius * 0.3;
  const thick = (radius - inner) / Math.max(1, data.length);
  const max = Math.max(1, ...data.map((datum) => valueOf(datum, key)));
  const ring = (index: number, angle: number) =>
    arc<null>()
      .innerRadius(inner + thick * index + 2)
      .outerRadius(inner + thick * (index + 1) - 2)
      .cornerRadius(4)
      .startAngle(0)
      .endAngle(angle)(null) ?? "";
  return {
    marks: [
      h.g.class("recharts-radial-bar").attr("transform", `translate(${cx},${cy})`).children(
        data.map((datum, index) =>
          h.g.on("pointerenter", ChartMessage.EnteredDatum({ index })).children(
            h.path
              .class("recharts-radial-bar-background-sector")
              .attrs(n({ d: ring(index, Math.PI * 2 - 0.0001), fill: "var(--muted)" })),
            h.path
              .class("recharts-sector")
              .attrs(n({ d: ring(index, (valueOf(datum, key) / max) * Math.PI * 1.75), fill: fill(datum) })),
          ),
        ),
        text,
      ),
    ],
    points: data.map((_, index) => [cx, cy - inner - thick * (index + 0.5)]),
  };
};

const drawRadar = (h: Html.H<ChartMessage>, props: ChartProps, frame: Frame): Drawing<ChartMessage> => {
  const { category, data, series } = props;
  const radius = Math.max(10, Math.min(frame.width, frame.height) / 2 - 28);
  const [cx, cy] = [frame.width / 2, frame.height / 2];
  const max = Math.max(1, ...data.flatMap((datum) => series.map((key) => valueOf(datum, key))));
  const angle = (index: number) => (index / Math.max(1, data.length)) * Math.PI * 2;
  const at = (index: number, distance: number): readonly [number, number] => [
    Math.sin(angle(index)) * distance,
    -Math.cos(angle(index)) * distance,
  ];
  const indexes = data.map((_, index) => index);
  const shape = (distance: (index: number) => number) =>
    lineRadial<number>().angle(angle).radius(distance).curve(curveLinearClosed)(indexes) ?? "";
  return {
    marks: [
      h.g.attr("transform", `translate(${cx},${cy})`).children(
        h.g.class("recharts-polar-grid").children(
          [0.25, 0.5, 0.75, 1].map((part) =>
            h.path.attrs(n({ d: shape(() => radius * part), fill: "none", stroke: "var(--border)" })),
          ),
          indexes.map((index) => {
            const [x, y] = at(index, radius);
            return h.line.attrs(n({ x1: "0", y1: "0", x2: x, y2: y, stroke: "var(--border)" }));
          }),
        ),
        series.map((key) =>
          h.path.class("recharts-radar-polygon").attrs(n({
            d: shape((index) => (valueOf(data[index]!, key) / max) * radius),
            fill: color(key),
            "fill-opacity": "0.6",
          })),
        ),
        indexes.map((index) => {
          const [x, y] = at(index, radius + 14);
          return h.svgText
            .class("fill-muted-foreground")
            .attrs(n({ x, y, "text-anchor": "middle", "dominant-baseline": "central" }))
            .children(String(data[index]![category]).slice(0, props.tickLength ?? 9));
        }),
        indexes.map((index) =>
          h.path
            .attrs(n({
              d:
                arc<null>()
                  .innerRadius(0)
                  .outerRadius(radius + 24)
                  .startAngle(angle(index) - Math.PI / data.length)
                  .endAngle(angle(index) + Math.PI / data.length)(null) ?? "",
              fill: "transparent",
            }))
            .on("pointerenter", ChartMessage.EnteredDatum({ index })),
        ),
      ),
    ],
    points: indexes.map((index) => {
      const [x, y] = at(index, (Math.max(...series.map((key) => valueOf(data[index]!, key))) / max) * radius);
      return [cx + x, cy + y];
    }),
  };
};
