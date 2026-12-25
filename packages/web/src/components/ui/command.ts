import { Check, Search } from "lucide";
import type { Html } from "effect/ui/html";
import type { Autocomplete } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled, styled } from "../../lib/ui.ts";
import type { Dialog as DialogRoot } from "./dialog.ts";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog.ts";
import { InputGroup, InputGroupAddon } from "./input-group.ts";

/**
 * cmdk is a filtered list that is always open. The kit's `Autocomplete` is
 * that with `inline`. Spread `commandProps` into its props. The first item
 * starts highlighted, which scrolls the page to it: for a command that isn't
 * in a dialog, set `autoHighlight: true` to wait until the user types.
 */
export { Autocomplete as Command } from "effect/ui/kit";

export const commandProps = { inline: true, open: true, autoHighlight: "always", loopFocus: true } as const;

/** `onEmit` of a command whose caller owns the search text. In a dialog, `dismissed` closes it on Escape. */
export const commandEvents = <M>(updated: (value: string) => M, dismissed?: () => M) => ({
  RequestedOpen: () => undefined,
  RequestedClose: ({ reason }: { readonly reason: string }) =>
    reason === "escape-key" ? dismissed?.() : undefined,
  Highlighted: () => undefined,
  Settled: () => undefined,
  // Picking an item would put its label in the input. cmdk keeps the search.
  Updated: ({ reason, value }: { readonly value: string; readonly reason: string }) =>
    reason === "item-press" || reason === "list-navigation" ? undefined : updated(value),
});

type CommandParts = Parts<typeof Autocomplete>;

export const CommandRoot = styled("div", "command", "flex size-full flex-col overflow-hidden rounded-xl! bg-popover p-1 text-popover-foreground");

export const CommandDialogContent = <M>(
  h: Html.H<M>,
  dialog: Parts<typeof DialogRoot>,
  options: Styled & {
    readonly title?: string;
    readonly description?: string;
    readonly showCloseButton?: boolean;
  } = {},
) =>
  DialogContent(h, dialog, {
    class: cn("top-1/3 translate-y-0 overflow-hidden rounded-xl! p-0", options.class),
    showCloseButton: options.showCloseButton ?? false,
  })?.children(
    DialogHeader(h, { class: "sr-only" }).children(
      DialogTitle(h, dialog).children(options.title ?? "Command Palette"),
      DialogDescription(h, dialog).children(options.description ?? "Search for a command to run..."),
    ),
  );

export const CommandInput = <M>(
  h: Html.H<M>,
  command: CommandParts,
  options: Styled & { readonly placeholder?: string } = {},
) =>
  h.div
    .attr("data-slot", "command-input-wrapper")
    .class("p-1 pb-0")
    .children(
      command.inputGroup(InputGroup(h, { class: "h-8! rounded-lg! border-input/30 bg-input/30 shadow-none! *:data-[slot=input-group-addon]:pl-2!" })).children(
        command.input(
          h.input
            .attrs({
              "data-slot": "command-input",
              placeholder: options.placeholder,
              "aria-label": options.placeholder ?? "Search",
            })
            .class(cn("w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50", options.class)),
        ),
        InputGroupAddon(h).children(Icon(h, Search, { class: "size-4 shrink-0 opacity-50" })),
      ),
    );

export const CommandList = <M>(h: Html.H<M>, command: CommandParts, options: Styled = {}) =>
  command.list(h.div.attr("data-slot", "command-list").class(cn("no-scrollbar max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-none", options.class)));

/** Always in the page as a live region, so it takes room only while nothing matches. */
export const CommandEmpty = <M>(h: Html.H<M>, command: CommandParts, options: Styled = {}) =>
  command.empty(
    h.div.attr("data-slot", "command-empty").class(cn(command.items.length === 0 && "py-6 text-center text-sm", options.class)),
  );

export const CommandGroup = <M>(
  h: Html.H<M>,
  command: CommandParts,
  options: Styled & { readonly group: string },
) =>
  command
    .group({
      element: h.div.attr("data-slot", "command-group").class(cn("overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground", options.class)),
      group: options.group,
    })
    .children(
      command
        .groupLabel({ element: h.div.attr("cmdk-group-heading", ""), group: options.group })
        .children(options.group),
    );

export const CommandSeparator = <M>(h: Html.H<M>, command: CommandParts, options: Styled = {}) =>
  command.separator(h.div.attr("data-slot", "command-separator").class(cn("-mx-1 h-px bg-border", options.class)));

export const CommandItem = <M>(
  h: Html.H<M>,
  command: CommandParts,
  options: Styled & { readonly value: string; readonly checked?: boolean; readonly onSelect?: M | undefined },
) => {
  const element = h.div
    .attrs({ "data-slot": "command-item", "data-checked": options.checked ? "true" : undefined })
    .class(cn("group/command-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-highlighted:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-highlighted:*:[svg]:text-foreground", options.class));
  return command
    .item({
      element: options.onSelect === undefined ? element : element.on("click", options.onSelect),
      value: options.value,
    })
    .forward((item) => item.children(Icon(h, Check, { class: "ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100" })));
};

export const CommandShortcut = styled("span", "command-shortcut", "ml-auto text-xs tracking-widest text-muted-foreground group-data-highlighted/command-item:text-foreground");
