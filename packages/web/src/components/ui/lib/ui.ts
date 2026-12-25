import { cn } from "cn";
import type { IconNode } from "lucide";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";

export { cn };

/** What every component takes: classes merged after its own, as shadcn's `className`. */
export interface Styled {
  readonly class?: string | undefined;
}

/** A builder of `<K>` that sends `M`. */
export type El<M, K extends keyof HTMLElementTagNameMap> = Html.Element<
  M,
  never,
  Html.EventsOf<K>,
  HTMLElementTagNameMap[K],
  K
>;

/** Any builder that takes children, for shadcn's `render` prop. */
export type AnyEl<M> = Html.Element<M, never, any, any, any>;

/** The parts a kit component passes to its `view`. */
export type Parts<C> = Component.Headless.Parts<C>;

export type Children<M> = View.Children<M>;

/** One child, as `.children()` takes it. */
export type Child<M> = View.Content<M> | string | false | null | undefined;

/** One child or a list of them: React's `ReactNode`. */
export type Slot<M> = View.Input<M>;

/** A component that is one element with a `data-slot` and classes. */
export const styled =
  <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    slot: string,
    base = "",
    attributes: Readonly<Record<string, string>> = {},
  ) =>
  <M>(h: Html.H<M>, options: Styled = {}): El<M, K> =>
    (h as unknown as Record<string, El<M, K>>)[tag]!
      .attrs({ "data-slot": slot, ...attributes })
      .class(cn(base, options.class));

/** A lucide icon, with the attributes lucide-react gives it. */
export const Icon = <M>(h: Html.H<M>, icon: IconNode, options: Styled = {}) =>
  h.svg
    .class(cn("lucide", options.class))
    .attrs({
      width: "24",
      height: "24",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    })
    .children(
      icon.map(([tag, attributes]) =>
        (h as unknown as Record<string, typeof h.path>)[tag]!.attrs(
          Object.fromEntries(Object.entries(attributes).map(([k, v]) => [k, String(v)])),
        ),
      ),
    );

/** `onEmit` of a popup whose caller owns `open`. */
export const popupEvents = <M>(setOpen: (open: boolean) => M) => ({
  RequestedOpen: () => setOpen(true),
  RequestedClose: () => setOpen(false),
  Settled: () => undefined,
});

/** `onEmit` of a menu whose caller owns `open`. */
export const menuEvents = <M>(
  setOpen: (open: boolean) => M,
  picked?: (event: { readonly value: string; readonly checked?: boolean | undefined }) => M,
) => ({
  ...popupEvents(setOpen),
  Highlighted: () => undefined,
  RequestedQuery: () => undefined,
  Picked: (event: { readonly value: string; readonly checked?: boolean | undefined }) => picked?.(event),
});
