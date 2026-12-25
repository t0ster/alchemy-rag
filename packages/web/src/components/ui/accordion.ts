import { ChevronDown, ChevronUp } from "lucide";
import type { Html } from "effect/ui/html";
import type { AccordionItem as KitAccordionItem, Accordion as KitAccordion } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled } from "../../lib/ui.ts";

export { Accordion, AccordionItem } from "effect/ui/kit";

type Item = Parts<typeof KitAccordionItem>;

export const AccordionRoot = <M>(h: Html.H<M>, accordion: Parts<typeof KitAccordion>, options: Styled = {}) =>
  accordion.root(h.div.attr("data-slot", "accordion").class(cn("flex w-full flex-col", options.class)));

export const AccordionItemRoot = <M>(h: Html.H<M>, item: Item, options: Styled = {}) =>
  item.root(h.div.attr("data-slot", "accordion-item").class(cn("not-last:border-b", options.class)));

export const AccordionTrigger = <M>(h: Html.H<M>, item: Item, options: Styled = {}) =>
  item
    .trigger(h.button.attr("data-slot", "accordion-trigger").class(cn("group/accordion-trigger relative flex flex-1 items-start justify-between rounded-lg border border-transparent py-2.5 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:after:border-ring aria-disabled:pointer-events-none aria-disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:ml-auto **:data-[slot=accordion-trigger-icon]:size-4 **:data-[slot=accordion-trigger-icon]:text-muted-foreground", options.class)))
    .forward((trigger) =>
      item.header(h.h3.class("flex")).children(
        trigger.children(
          Icon(h, ChevronDown, { class: "pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden" }).attr("data-slot", "accordion-trigger-icon"),
          Icon(h, ChevronUp, { class: "pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline" }).attr("data-slot", "accordion-trigger-icon"),
        ),
      ),
    );

export const AccordionContent = <M>(h: Html.H<M>, item: Item, options: Styled = {}) => {
  const panel = item.panel(h.div.attr("data-slot", "accordion-content").class("overflow-hidden text-sm data-open:animate-accordion-down data-closed:animate-accordion-up"));
  return panel && h.div.class(cn("h-(--accordion-panel-height) pt-0 pb-2.5 data-ending-style:h-0 data-starting-style:h-0 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4", options.class)).forward((content) => panel.children(content));
};
