import type { Html } from "effect/ui/html";
import { popupEvents, type Styled } from "../ui/lib/ui.ts";
import { Select, SelectContent, SelectGroup, SelectItem, selectProps, SelectTrigger, SelectValue } from "../ui/select.ts";

export interface SelectMenuOptions<M> extends Styled {
  /** The trigger's `id`, for a `Label`. */
  readonly id: string;
  /** Names the trigger where there is no `Label`. */
  readonly label?: string;
  readonly options: ReadonlyArray<string | { readonly value: string; readonly label: string }>;
  readonly value: string | null;
  readonly onPick: (value: string) => M;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => M;
  readonly placeholder?: string;
  readonly size?: "sm" | "default";
  readonly align?: "start" | "center" | "end";
  /** Opens above or below the trigger, in place of over it. */
  readonly side?: "top" | "bottom";
  readonly contentClass?: string;
  readonly itemClass?: string;
}

/** A `Select` of one list of options, which is all that the blocks need. */
export const SelectMenu = <M>(h: Html.H<M>, menu: SelectMenuOptions<M>) => {
  const group = "options";
  const items = menu.options.map((option) => ({ ...(typeof option === "string" ? { value: option, label: option } : option), group }));
  return Select(h, {
    key: menu.id,
    props: {
      id: menu.id,
      ...selectProps,
      align: menu.align ?? selectProps.align,
      side: menu.side ?? selectProps.side,
      alignItemWithTrigger: menu.side === undefined,
      open: menu.open,
      value: menu.value,
      items,
      placeholder: menu.placeholder ?? "",
    },
    onEmit: {
      ...popupEvents(menu.onOpen),
      Picked: ({ value }) => (typeof value === "string" ? menu.onPick(value) : undefined),
    },
    view: (select) =>
      h.div.class("contents").children(
        SelectTrigger(h, select, {
          size: menu.size ?? "default",
          class: menu.class,
          element: h.button.attr("aria-label", menu.label),
        }).children(SelectValue(h, select)),
        SelectContent(h, select, { class: menu.contentClass }).children(
          SelectGroup(h, select, { group }).children(
            items.map(({ label, value }) => SelectItem(h, select, { value, class: menu.itemClass }).children(label)),
          ),
        ),
      ),
  });
};
