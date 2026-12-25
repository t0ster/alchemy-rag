import EmblaCarousel from "embla-carousel";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ChevronLeft, ChevronRight } from "lucide";
import { cn, Icon, type Styled, styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

export const CarouselState = Schema.Struct({
  index: Schema.Number,
  count: Schema.Number,
  canScrollPrev: Schema.Boolean,
  canScrollNext: Schema.Boolean,
});
export type CarouselState = typeof CarouselState.Type;

export const carouselStart: CarouselState = { index: 0, count: 0, canScrollPrev: false, canScrollNext: false };

/** The caller keeps the state and passes the same control to every part. */
export interface CarouselControl<M> {
  readonly state: CarouselState;
  readonly onChange: (state: CarouselState) => M;
  readonly orientation?: "horizontal" | "vertical";
  readonly loop?: boolean;
  readonly align?: "start" | "center" | "end";
}

const AttachCarousel = Mount.makeStream(
  "AttachCarousel",
  {
    args: {
      axis: Schema.Literals(["x", "y"]),
      loop: Schema.Boolean,
      align: Schema.Literals(["start", "center", "end"]),
      index: Schema.Number,
    },
  },
  (node: HTMLElement, { align, axis, index, loop }, changes) =>
    Stream.callback<CarouselState>(
      Effect.fnUntraced(function* (queue) {
        const embla = yield* Effect.acquireRelease(
          Effect.sync(() => EmblaCarousel(node, { align, axis, loop, startIndex: index })),
          (api) => Effect.sync(() => api.destroy()),
        );
        const report = () =>
          Queue.offerUnsafe(queue, {
            index: embla.selectedScrollSnap(),
            count: embla.scrollSnapList().length,
            canScrollPrev: embla.canScrollPrev(),
            canScrollNext: embla.canScrollNext(),
          });
        embla.on("select", report).on("reInit", report);
        report();
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const count = embla.scrollSnapList().length;
            const wanted = count === 0 ? 0 : (next.index + count) % count;
            if (wanted !== embla.selectedScrollSnap()) embla.scrollTo(wanted);
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const step = <M>(carousel: CarouselControl<M>, by: number) =>
  carousel.onChange({ ...carousel.state, index: carousel.state.index + by });

export const Carousel = <M>(h: Html.H<M>, carousel: CarouselControl<M>, options: Styled = {}) =>
  h.div
    .attrs({ role: "region", "aria-roledescription": "carousel", "data-slot": "carousel" })
    .class(cn("relative", options.class))
    .on("keydown", ({ key }) =>
      key === "ArrowLeft" && carousel.state.canScrollPrev
        ? step(carousel, -1)
        : key === "ArrowRight" && carousel.state.canScrollNext
          ? step(carousel, 1)
          : undefined,
    );

export const CarouselContent = <M>(h: Html.H<M>, carousel: CarouselControl<M>, options: Styled = {}) => {
  const horizontal = carousel.orientation !== "vertical";
  return h.div.class(cn("flex", horizontal ? "-ml-4" : "-mt-4 flex-col", options.class)).forward((track) =>
    h.div
      .class("overflow-hidden")
      .attr("data-slot", "carousel-content")
      .onMount(
        AttachCarousel({
          axis: horizontal ? "x" : "y",
          loop: carousel.loop ?? false,
          align: carousel.align ?? "center",
          index: carousel.state.index,
        }).pipe(Mount.map(carousel.onChange)),
      )
      .children(track),
  );
};

export const CarouselItem = <M>(h: Html.H<M>, carousel: CarouselControl<M>, options: Styled = {}) =>
  h.div
    .attrs({ role: "group", "aria-roledescription": "slide", "data-slot": "carousel-item" })
    .class(cn("min-w-0 shrink-0 grow-0 basis-full", carousel.orientation === "vertical" ? "pt-4" : "pl-4", options.class));

export const CarouselPrevious = <M>(h: Html.H<M>, carousel: CarouselControl<M>, options: ButtonOptions<M> = {}) =>
  Button(h, {
    slot: "carousel-previous",
    variant: "outline",
    size: "icon-sm",
    ...options,
    disabled: !carousel.state.canScrollPrev,
    onPress: step(carousel, -1),
    class: cn("absolute touch-manipulation rounded-full", carousel.orientation === "vertical" ? "-top-12 left-1/2 -translate-x-1/2 rotate-90" : "inset-y-0 -left-12 my-auto", options.class),
  }).children(Icon(h, ChevronLeft, { class: "rtl:rotate-180" }), h.span.class("sr-only").children("Previous slide"));

export const CarouselNext = <M>(h: Html.H<M>, carousel: CarouselControl<M>, options: ButtonOptions<M> = {}) =>
  Button(h, {
    slot: "carousel-next",
    variant: "outline",
    size: "icon-sm",
    ...options,
    disabled: !carousel.state.canScrollNext,
    onPress: step(carousel, 1),
    class: cn("absolute touch-manipulation rounded-full", carousel.orientation === "vertical" ? "-bottom-12 left-1/2 -translate-x-1/2 rotate-90" : "inset-y-0 -right-12 my-auto", options.class),
  }).children(Icon(h, ChevronRight, { class: "rtl:rotate-180" }), h.span.class("sr-only").children("Next slide"));
