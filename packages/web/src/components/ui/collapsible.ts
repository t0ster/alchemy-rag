import type { Html } from "effect/ui/html";
import type { Collapsible as KitCollapsible } from "effect/ui/kit";
import { cn, type El, type Parts, type Styled } from "../../lib/ui.ts";

export { Collapsible } from "effect/ui/kit";

type CollapsibleParts = Parts<typeof KitCollapsible>;

export const CollapsibleRoot = <M>(h: Html.H<M>, collapsible: CollapsibleParts, options: Styled = {}) =>
  collapsible.root(h.div.attr("data-slot", "collapsible").class(cn(options.class)));

export const CollapsibleTrigger = <M>(
  h: Html.H<M>,
  collapsible: CollapsibleParts,
  element: El<M, "button"> = h.button,
) => collapsible.trigger(element.attr("data-slot", "collapsible-trigger"));

export const CollapsibleContent = <M>(h: Html.H<M>, collapsible: CollapsibleParts, options: Styled = {}) =>
  collapsible.panel(h.div.attr("data-slot", "collapsible-content").class(cn(options.class)));
