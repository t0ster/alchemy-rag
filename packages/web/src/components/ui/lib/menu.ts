import { Check, ChevronRight } from "lucide";
import type { Html } from "effect/ui/html";
import type { Menu } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled } from "./ui.ts";

type AllParts = Parts<typeof Menu>;

/** The parts that a `Menu` and a `ContextMenu` share. */
export type MenuParts = Pick<
  AllParts,
  | "positioner"
  | "popup"
  | "group"
  | "groupLabel"
  | "item"
  | "checkboxItem"
  | "checkboxItemIndicator"
  | "radioGroup"
  | "radioItem"
  | "radioItemIndicator"
  | "separator"
>;

export type SubmenuParts = MenuParts & Pick<AllParts, "submenuTrigger">;

export interface ItemOptions extends Styled {
  readonly value: string;
  readonly inset?: boolean;
}

/**
 * shadcn draws dropdown, context and menubar menus from the same parts with
 * slightly different classes. This builds one such family.
 */
export const menuFamily = (
  slot: string,
  classes: {
    readonly positioner: string;
    readonly content: string;
    readonly label: string;
    readonly item: string;
    readonly subTrigger: string;
    readonly subContent: string;
    readonly checkboxItem: string;
    readonly checkboxIndicator: string;
    readonly radioItem: string;
    readonly radioIndicator: string;
    readonly separator: string;
    readonly shortcut: string;
  },
) => {
  const flag = (on: boolean | undefined) => (on ? "" : undefined);

  const Content = <M>(h: Html.H<M>, menu: MenuParts, options: Styled & { readonly slot?: string } = {}) =>
    menu
      .popup(h.div.attr("data-slot", options.slot ?? `${slot}-content`).class(cn(classes.content, options.class)))
      .forward((popup) => menu.positioner(h.div.class(classes.positioner)).children(popup));

  return {
    Content,

    SubContent: <M>(h: Html.H<M>, menu: MenuParts, options: Styled = {}) =>
      Content(h, menu, { slot: `${slot}-sub-content`, class: cn(classes.subContent, options.class) }),

    Group: <M>(h: Html.H<M>, menu: MenuParts, options: { readonly group: string }) =>
      menu.group({ element: h.div.attr("data-slot", `${slot}-group`), group: options.group }),

    Label: <M>(
      h: Html.H<M>,
      menu: MenuParts,
      options: Styled & { readonly group: string; readonly inset?: boolean },
    ) =>
      menu.groupLabel({
        element: h.div
          .attrs({ "data-slot": `${slot}-label`, "data-inset": flag(options.inset) })
          .class(cn(classes.label, options.class)),
        group: options.group,
      }),

    Item: <M>(
      h: Html.H<M>,
      menu: MenuParts,
      options: ItemOptions & { readonly variant?: "default" | "destructive" },
    ) =>
      menu.item({
        element: h.div
          .attrs({
            "data-slot": `${slot}-item`,
            "data-inset": flag(options.inset),
            "data-variant": options.variant ?? "default",
          })
          .class(cn(classes.item, options.class)),
        value: options.value,
      }),

    SubTrigger: <M>(h: Html.H<M>, menu: MenuParts, submenu: SubmenuParts, options: ItemOptions) =>
      menu
        .item({
          element: submenu.submenuTrigger(
            h.div
              .attrs({ "data-slot": `${slot}-sub-trigger`, "data-inset": flag(options.inset) })
              .class(cn(classes.subTrigger, options.class)),
          ),
          value: options.value,
        })
        .forward((item) => item.children(Icon(h, ChevronRight, { class: "ml-auto rtl:rotate-180" }))),

    CheckboxItem: <M>(h: Html.H<M>, menu: MenuParts, options: ItemOptions) =>
      menu
        .checkboxItem({
          element: h.div
            .attrs({ "data-slot": `${slot}-checkbox-item`, "data-inset": flag(options.inset) })
            .class(cn(classes.checkboxItem, options.class)),
          value: options.value,
        })
        .children(
          h.span
            .class(classes.checkboxIndicator)
            .attr("data-slot", `${slot}-checkbox-item-indicator`)
            .children(menu.checkboxItemIndicator({ element: h.span, value: options.value })?.children(Icon(h, Check))),
        ),

    RadioGroup: <M>(h: Html.H<M>, menu: MenuParts) => menu.radioGroup(h.div.attr("data-slot", `${slot}-radio-group`)),

    RadioItem: <M>(h: Html.H<M>, menu: MenuParts, options: ItemOptions) =>
      menu
        .radioItem({
          element: h.div
            .attrs({ "data-slot": `${slot}-radio-item`, "data-inset": flag(options.inset) })
            .class(cn(classes.radioItem, options.class)),
          value: options.value,
        })
        .children(
          h.span
            .class(classes.radioIndicator)
            .attr("data-slot", `${slot}-radio-item-indicator`)
            .children(menu.radioItemIndicator({ element: h.span, value: options.value })?.children(Icon(h, Check))),
        ),

    Separator: <M>(h: Html.H<M>, menu: MenuParts, options: Styled = {}) =>
      menu.separator(h.div.attr("data-slot", `${slot}-separator`).class(cn(classes.separator, options.class))),

    Shortcut: <M>(h: Html.H<M>, options: Styled = {}) =>
      h.span.attr("data-slot", `${slot}-shortcut`).class(cn(classes.shortcut, options.class)),
  };
};
