import type { Html } from "effect/ui/html";
import type { Slider as KitSlider } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";

export { Slider } from "effect/ui/kit";

type SliderParts = Parts<typeof KitSlider>;

/** The thumb's `size-3`, in px. */
const thumb = 12;

/** `labels` names each thumb. `min` and `max` repeat the `Slider`'s own props. */
export const SliderRoot = <M>(
  h: Html.H<M>,
  slider: SliderParts,
  options: Styled & { readonly labels: ReadonlyArray<string>; readonly min?: number; readonly max?: number },
) => {
  const { max = 100, min = 0 } = options;
  const vertical = slider.orientation === "vertical";
  // Base UI's `thumbAlignment="edge"`: the thumbs stay inside the track.
  const at = (value: number) => {
    const fraction = max === min ? 0 : (value - min) / (max - min);
    return `calc(${fraction * 100}% + ${thumb / 2 - thumb * fraction}px)`;
  };
  const start = slider.values.length > 1 ? at(Math.min(...slider.values)) : "0px";
  const size = `calc(${at(Math.max(...slider.values))} - ${start})`;
  return slider.root(h.div.attr("data-slot", "slider").class(cn("data-horizontal:w-full data-vertical:h-full", options.class))).children(
    slider.control(h.div.class("relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col")).children(
      slider.track(h.div.attr("data-slot", "slider-track").class("relative grow overflow-hidden rounded-full bg-muted select-none data-horizontal:h-1 data-horizontal:w-full data-vertical:h-full data-vertical:w-1")).children(
        slider.indicator(
          h.div
            .attr("data-slot", "slider-range")
            .class("bg-primary select-none data-horizontal:h-full data-vertical:w-full")
            .style({ position: "absolute", ...(vertical ? { bottom: start, height: size } : { insetInlineStart: start, width: size }) }),
        ),
      ),
      slider.values.map((value, index) =>
        slider
          .thumb({
            element: h.div
              .attr("data-slot", "slider-thumb")
              // The focus is on the hidden input inside the thumb.
              .class(cn("relative block size-3 shrink-0 rounded-full border border-ring bg-white ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 disabled:pointer-events-none disabled:opacity-50", "has-focus-visible:ring-3 has-disabled:pointer-events-none"))
              .style({
                position: "absolute",
                ...(vertical
                  ? { bottom: at(value), left: "50%", transform: "translate(-50%, 50%)" }
                  : { insetInlineStart: at(value), marginInlineStart: `${-thumb / 2}px`, top: "50%", transform: "translateY(-50%)" }),
              }),
            input: h.input.attr("aria-label", options.labels[index] ?? `Value ${index + 1}`),
            index,
          })
          .key(String(index)),
      ),
    ),
  );
};
