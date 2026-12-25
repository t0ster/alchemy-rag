import { ChevronRight } from "lucide";
import type { Html } from "effect/ui/html";
import type { Collapsible } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled, styled } from "../../lib/ui.ts";
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from "./collapsible.ts";

export { Collapsible as TraceCollapsible } from "effect/ui/kit";

type CollapsibleParts = Parts<typeof Collapsible>;

export const Trace = styled("div", "trace", "flex w-full min-w-0 flex-col gap-2 *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none *:has-[>[data-slot=trace-line]]:focus-visible:ring-3 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50");

export const TraceLine = <M>(
  h: Html.H<M>,
  options: Styled & { readonly status?: "running" | "error" | "pending" | undefined } = {},
) => h.span.attrs({ "data-slot": "trace-line", "data-status": options.status }).class(cn("flex w-fit max-w-full min-w-0 items-center gap-2 text-sm text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer", options.class));

export const TraceIcon = styled("span", "trace-icon", "flex size-4 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ml-1", { "aria-hidden": "true" });
export const TraceTitle = styled("span", "trace-title", "min-w-0 truncate motion-reduce:shimmer-none");
export const TraceDescription = styled("span", "trace-description", "shrink-0 text-muted-foreground/70 tabular-nums");

export const TraceCollapsibleRoot = <M>(h: Html.H<M>, collapsible: CollapsibleParts, options: Styled = {}) =>
  CollapsibleRoot(h, collapsible, { class: cn("flex w-full min-w-0 flex-col", options.class) }).attr("data-slot", "trace-collapsible");

export const TraceCollapsibleTrigger = <M>(h: Html.H<M>, collapsible: CollapsibleParts, options: Styled = {}) =>
  CollapsibleTrigger(h, collapsible)
    .attr("data-slot", "trace-collapsible-trigger")
    .class(cn("group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-md text-left text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 has-[[data-status=error]]:text-destructive", options.class))
    .forward((trigger) => trigger.children(TraceIcon(h, { class: "transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90" }).children(Icon(h, ChevronRight))));

export const TraceCollapsibleContent = <M>(h: Html.H<M>, collapsible: CollapsibleParts, options: Styled = {}) => {
  const panel = CollapsibleContent(h, collapsible, { class: "h-(--collapsible-panel-height) min-w-0 overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0" })?.attr("data-slot", "trace-collapsible-content");
  return (
    panel &&
    h.div
      .attr("data-slot", "trace-collapsible-content-inner")
      .class(cn("mt-2 mb-1 ml-[calc(--spacing(2)-1px)] min-w-0 border-l pr-1 pl-4 leading-relaxed wrap-break-word text-muted-foreground", options.class))
      .forward((inner) => panel.children(inner))
  );
};
