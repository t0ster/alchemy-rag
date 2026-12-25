import type { Html } from "effect/ui/html";
import type { ScrollArea as KitScrollArea } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";

export { ScrollArea } from "effect/ui/kit";

type ScrollAreaParts = Parts<typeof KitScrollArea>;

/** The children go in the viewport. `orientation` picks the scrollbars. */
export const ScrollAreaRoot = <M>(
  h: Html.H<M>,
  scrollArea: ScrollAreaParts,
  options: Styled & { readonly orientation?: "vertical" | "horizontal" | "both"; readonly label?: string } = {},
) => {
  const orientation = options.orientation ?? "vertical";
  return scrollArea.content(h.div).forward((content) =>
    scrollArea.root(h.div.attr("data-slot", "scroll-area").class(cn("relative", options.class))).children(
      scrollArea
        .viewport(h.div.attrs({ "data-slot": "scroll-area-viewport", "aria-label": options.label }).class("size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1"))
        .children(content),
      orientation !== "horizontal" && ScrollBar(h, scrollArea),
      orientation !== "vertical" && ScrollBar(h, scrollArea, { orientation: "horizontal" }),
      scrollArea.corner(h.div),
    ),
  );
};

export const ScrollBar = <M>(
  h: Html.H<M>,
  scrollArea: ScrollAreaParts,
  options: Styled & { readonly orientation?: "vertical" | "horizontal" } = {},
) => {
  const orientation = options.orientation ?? "vertical";
  return scrollArea.scrollbar({
    element: h.div
      .attrs({ "data-slot": "scroll-area-scrollbar", "data-orientation": orientation })
      .class(cn("flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent", options.class)),
    thumb: h.div.attr("data-slot", "scroll-area-thumb").class("relative flex-1 rounded-full bg-border"),
    orientation,
  });
};
