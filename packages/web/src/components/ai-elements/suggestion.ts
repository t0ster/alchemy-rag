import type { Html } from "effect/ui/html";
import { Button } from "../ui/button.ts";

/** Prompts to send in one click, in a row that scrolls. */
export const Suggestions = <M>(h: Html.H<M>, options: { readonly suggestions: ReadonlyArray<string>; readonly onSelect: (text: string) => M }) =>
  h.div.class("flex scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain").children(
    options.suggestions.map((suggestion) =>
      Button(h, { variant: "outline", size: "sm", class: "shrink-0", onPress: options.onSelect(suggestion) }).key(suggestion).children(suggestion),
    ),
  );
