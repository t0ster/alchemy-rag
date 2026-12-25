import { Effect, Queue, Schema, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn, type Styled } from "../../lib/ui.ts";

/** Percentages that add up to 100, one for each panel. The caller keeps them. */
export interface ResizableControl<M> {
  readonly sizes: ReadonlyArray<number>;
  readonly onResize: (sizes: ReadonlyArray<number>) => M;
  readonly orientation?: "horizontal" | "vertical";
  /** The smallest a panel gets, in percent. */
  readonly minSize?: number;
}

/** Moves the border after panel `index` by `delta` percent, within `min`. */
export const resize = (sizes: ReadonlyArray<number>, index: number, delta: number, min: number) => {
  const before = sizes[index];
  const after = sizes[index + 1];
  if (before === undefined || after === undefined) return sizes;
  const by = Math.max(min - before, Math.min(after - min, delta));
  return sizes.map((size, at) => (at === index ? before + by : at === index + 1 ? after - by : size));
};

const DragHandles = Mount.makeStream(
  "DragHandles",
  {
    args: {
      sizes: Schema.Array(Schema.Number),
      vertical: Schema.Boolean,
      min: Schema.Number,
    },
  },
  (group: HTMLElement, args, changes) =>
    Stream.callback<ReadonlyArray<number>>(
      Effect.fnUntraced(function* (queue) {
        let current = args;
        const handles = () =>
          Array.from(group.children).filter((child) => child.getAttribute("data-slot") === "resizable-handle");
        const handleOf = (event: Event) => {
          const handle = (event.target as Element).closest("[data-slot=resizable-handle]");
          return handle?.parentElement === group ? handles().indexOf(handle) : -1;
        };
        let drag: { readonly index: number; readonly from: number; readonly sizes: ReadonlyArray<number> } | undefined;
        const at = (event: PointerEvent) => (current.vertical ? event.clientY : event.clientX);
        const down = (event: PointerEvent) => {
          const index = handleOf(event);
          if (index < 0 || event.button !== 0) return;
          event.preventDefault();
          (event.target as HTMLElement).closest<HTMLElement>("[data-slot=resizable-handle]")?.focus();
          group.setPointerCapture(event.pointerId);
          drag = { index, from: at(event), sizes: current.sizes };
        };
        const move = (event: PointerEvent) => {
          if (drag === undefined) return;
          const box = group.getBoundingClientRect();
          const rtl = !current.vertical && getComputedStyle(group).direction === "rtl" ? -1 : 1;
          const delta = ((at(event) - drag.from) / (current.vertical ? box.height : box.width)) * 100 * rtl;
          Queue.offerUnsafe(queue, resize(drag.sizes, drag.index, delta, current.min));
        };
        const up = () => {
          drag = undefined;
        };
        const key = (event: KeyboardEvent) => {
          const index = handleOf(event);
          if (index < 0) return;
          const delta = (current.vertical ? { ArrowUp: -5, ArrowDown: 5 } : { ArrowLeft: -5, ArrowRight: 5 })[
            event.key as never
          ] ?? ({ Home: -100, End: 100 } as Record<string, number>)[event.key];
          if (delta === undefined) return;
          event.preventDefault();
          Queue.offerUnsafe(queue, resize(current.sizes, index, delta, current.min));
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const options = { signal: controller.signal };
            group.addEventListener("pointerdown", down, options);
            group.addEventListener("pointermove", move, options);
            group.addEventListener("pointerup", up, options);
            group.addEventListener("pointercancel", up, options);
            group.addEventListener("keydown", key, options);
            return controller;
          }),
          (controller) => Effect.sync(() => controller.abort()),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            current = next;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

export const ResizablePanelGroup = <M>(h: Html.H<M>, group: ResizableControl<M>, options: Styled = {}) =>
  h.div
    .attrs({ "data-slot": "resizable-panel-group", "aria-orientation": group.orientation ?? "horizontal" })
    .class(cn("flex h-full w-full aria-[orientation=vertical]:flex-col", options.class))
    .onMount(
      DragHandles({
        sizes: group.sizes,
        vertical: group.orientation === "vertical",
        min: group.minSize ?? 10,
      }).pipe(Mount.map(group.onResize)),
    );

export const ResizablePanel = <M>(
  h: Html.H<M>,
  group: ResizableControl<M>,
  options: Styled & { readonly index: number },
) =>
  h.div
    .attr("data-slot", "resizable-panel")
    .style({ flex: `${group.sizes[options.index] ?? 0} 1 0px` })
    .class(cn("min-h-0 min-w-0 overflow-hidden", options.class));

/** `index` is that of the panel before it. */
export const ResizableHandle = <M>(
  h: Html.H<M>,
  group: ResizableControl<M>,
  options: Styled & { readonly index: number; readonly withHandle?: boolean },
) => {
  const vertical = group.orientation === "vertical";
  return h.div
    .attrs({
      "data-slot": "resizable-handle",
      role: "separator",
      tabindex: "0",
      "aria-label": "Resize",
      "aria-orientation": vertical ? "horizontal" : "vertical",
      "aria-valuenow": String(Math.round(group.sizes[options.index] ?? 0)),
      "aria-valuemin": String(group.minSize ?? 10),
      "aria-valuemax": "100",
    })
    .class(cn("relative flex w-px items-center justify-center bg-border ring-offset-background after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>div]:rotate-90", "touch-none", vertical ? "cursor-row-resize" : "cursor-col-resize", options.class))
    .children(options.withHandle && h.div.class("z-10 flex h-6 w-1 shrink-0 rounded-lg bg-border"));
};
