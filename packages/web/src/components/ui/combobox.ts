import { Check, ChevronDown, X } from "lucide";
import type { Html } from "effect/ui/html";
import type { Combobox as KitCombobox } from "effect/ui/kit";
import { cn, type El, Icon, type Parts, type Styled } from "../../lib/ui.ts";
import { Button } from "./button.ts";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group.ts";

export { Combobox } from "effect/ui/kit";

type ComboboxParts = Parts<typeof KitCombobox>;
type InputElement<M> = Html.VoidElement<M, never, Html.EventsOf<"input">, HTMLInputElement, "input">;

/** shadcn's defaults for `ComboboxContent`. The kit takes them on the root. */
export const comboboxProps = { side: "bottom", align: "start", sideOffset: 6 } as const;

export const ComboboxValue = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled = {}) =>
  combobox.value(h.span.attr("data-slot", "combobox-value").class(cn(options.class)));

/** Pass a `Button` as `element` for shadcn's `render={<Button />}`. */
export const ComboboxTrigger = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly element?: El<M, "button"> } = {},
) =>
  combobox
    .trigger(
      (options.element ?? (h.button as El<M, "button">))
        .attr("data-slot", "combobox-trigger")
        .class(cn("[&_svg:not([class*='size-'])]:size-4", options.class)),
    )
    .forward((trigger) => trigger.children(Icon(h, ChevronDown, { class: "pointer-events-none size-4 text-muted-foreground" })));

export const ComboboxClear = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled & { readonly disabled?: boolean } = {}) =>
  combobox
    .clear({
      element: InputGroupButton(h, {
        slot: "combobox-clear",
        size: "icon-xs",
        disabled: options.disabled,
        class: options.class,
      }).attr("aria-label", "Clear"),
    })
    ?.children(Icon(h, X, { class: "pointer-events-none" }));

export const ComboboxInput = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & {
    readonly placeholder?: string;
    readonly disabled?: boolean;
    readonly showTrigger?: boolean;
    readonly showClear?: boolean;
    readonly element?: InputElement<M>;
  } = {},
) =>
  combobox.inputGroup(InputGroup(h, { class: cn("w-auto", options.class) })).children(
    combobox.input(
      InputGroupInput(h, {
        placeholder: options.placeholder,
        disabled: options.disabled,
        element: options.element,
      }),
    ),
    InputGroupAddon(h, { align: "inline-end" }).children(
      (options.showTrigger ?? true) &&
        ComboboxTrigger(h, combobox, {
          element: InputGroupButton(h, {
            size: "icon-xs",
            variant: "ghost",
            disabled: options.disabled,
            class: "group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent",
          }).attr("aria-label", "Toggle suggestions"),
        }).attr("data-slot", "input-group-button"),
      options.showClear && ComboboxClear(h, combobox),
    ),
  );

export const ComboboxContent = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly chips?: boolean } = {},
) =>
  combobox
    .popup(
      h.div
        .attrs({ "data-slot": "combobox-content", "data-chips": String(options.chips ?? false) })
        .class(cn("cn-menu-target cn-menu-translucent group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[chips=true]:min-w-(--anchor-width) data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:border-input/30 *:data-[slot=input-group]:bg-input/30 *:data-[slot=input-group]:shadow-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class)),
    )
    .forward((popup) => combobox.positioner(h.div.class("isolate z-50")).children(popup))
    .attr("data-empty", combobox.listEmpty ? "" : undefined);

export const ComboboxList = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled = {}) =>
  combobox.list(
    h.div
      .attrs({ "data-slot": "combobox-list", "data-empty": combobox.listEmpty ? "" : undefined })
      .class(cn("no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0", options.class)),
  );

export const ComboboxItem = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly value: string },
) =>
  combobox
    .item({
      element: h.div.attr("data-slot", "combobox-item").class(cn("relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", options.class)),
      value: options.value,
    })
    .forward((item) =>
      item.children(
        combobox
          .itemIndicator({ element: h.span.class("pointer-events-none absolute right-2 flex size-4 items-center justify-center"), value: options.value })
          ?.children(Icon(h, Check, { class: "pointer-events-none" })),
      ),
    );

export const ComboboxGroup = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly group: string },
) =>
  combobox.group({
    element: h.div.attr("data-slot", "combobox-group").class(cn(options.class)),
    group: options.group,
  });

export const ComboboxLabel = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly group: string },
) =>
  combobox.groupLabel({
    element: h.div.attr("data-slot", "combobox-label").class(cn("px-2 py-1.5 text-xs text-muted-foreground", options.class)),
    group: options.group,
  });

export const ComboboxEmpty = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled = {}) =>
  combobox.empty(h.div.attr("data-slot", "combobox-empty").class(cn("hidden w-full justify-center py-2 text-center text-sm text-muted-foreground group-data-empty/combobox-content:flex", options.class)));

export const ComboboxSeparator = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled = {}) =>
  combobox.separator(h.div.attr("data-slot", "combobox-separator").class(cn("-mx-1 my-1 h-px bg-border", options.class)));

/** The chips hold the input, so they are the popup's anchor. */
export const ComboboxChips = <M>(h: Html.H<M>, combobox: ComboboxParts, options: Styled = {}) =>
  combobox.inputGroup(combobox.chips(h.div.attr("data-slot", "combobox-chips").class(cn("flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-input bg-transparent bg-clip-padding px-2.5 py-1 text-sm transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-data-[slot=combobox-chip]:px-1 dark:bg-input/30 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40", options.class))));

export const ComboboxChip = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly value: string; readonly label: string; readonly showRemove?: boolean },
) =>
  combobox
    .chip({
      element: h.div.attr("data-slot", "combobox-chip").class(cn("flex h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm bg-muted px-1.5 text-xs font-medium whitespace-nowrap text-foreground has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pr-0", options.class)),
      value: options.value,
    })
    .children(
      options.label,
      (options.showRemove ?? true) &&
        combobox
          .chipRemove({
            element: Button(h, {
              slot: "combobox-chip-remove",
              variant: "ghost",
              size: "icon-xs",
              class: "-ml-1 opacity-50 hover:opacity-100",
            }).attr("aria-label", `Remove ${options.label}`),
            value: options.value,
          })
          .children(Icon(h, X, { class: "pointer-events-none" })),
    );

export const ComboboxChipsInput = <M>(
  h: Html.H<M>,
  combobox: ComboboxParts,
  options: Styled & { readonly placeholder?: string } = {},
) =>
  combobox.input(
    h.input
      .attrs({ "data-slot": "combobox-chip-input", placeholder: options.placeholder })
      .class(cn("min-w-16 flex-1 outline-none", options.class)),
  );
