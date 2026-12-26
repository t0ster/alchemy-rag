import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { ChevronDown } from "lucide";
import { type Child, Icon, menuEvents } from "../lib/ui.ts";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, dropdownMenuProps, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "../dropdown-menu.ts";
import { InputGroupButton } from "../input-group.ts";

interface Choice { readonly id: string; readonly name: string }
export interface ModelProvider { readonly name: string; readonly models: ReadonlyArray<Choice> }
/** Which of the two menus is open. */
export type ModelSelectorOpen = "model" | "effort" | null;

/** Two menus: the model the agent runs, and how hard it thinks. */
export const ModelSelector = <M>(
  h: Html.H<M>,
  options: {
    readonly t: Texts;
    readonly providers: ReadonlyArray<ModelProvider>;
    readonly efforts: ReadonlyArray<Choice>;
    readonly model: string;
    readonly effort: string;
    readonly open: ModelSelectorOpen;
    readonly onOpenChange: (open: ModelSelectorOpen) => M;
    readonly onChange: (picked: { readonly model: string } | { readonly effort: string }) => M;
  },
): ReadonlyArray<Child<M>> => {
  const menu = (
    kind: "model" | "effort",
    label: string,
    className: { readonly trigger?: string; readonly content: string },
    groups: ReadonlyArray<{ readonly name: string; readonly choices: ReadonlyArray<Choice> }>,
  ) => {
    const choices = groups.flatMap((group) => group.choices);
    const value = options[kind];
    const current = choices.find((choice) => choice.id === value) ?? choices[0];
    return DropdownMenu(h, {
      key: kind,
      props: {
        ...dropdownMenuProps,
        open: options.open === kind,
        items: choices.map(({ id, name }) => ({ value: id, label: name, checked: id === current?.id })),
      },
      onEmit: menuEvents(
        (open) => options.onOpenChange(open ? kind : null),
        ({ value }) => options.onChange(kind === "model" ? { model: value } : { effort: value }),
      ),
      view: (menu) =>
        h.div.class("contents").children(
          DropdownMenuTrigger(h, menu, InputGroupButton(h, { type: "button", size: "sm", variant: "outline", class: className.trigger }))
            .attr("aria-label", `${label}: ${current?.name}`)
            .children(
              kind === "effort" && h.span.class("text-muted-foreground").children(label),
              h.span.class("truncate").children(current?.name),
              Icon(h, ChevronDown),
            ),
          DropdownMenuContent(h, menu, { class: className.content }).children(
            DropdownMenuRadioGroup(h, menu).children(
              groups.flatMap((group, index) => [
                index > 0 && DropdownMenuSeparator(h, menu),
                DropdownMenuGroup(h, menu, { group: group.name }).children(
                  DropdownMenuLabel(h, menu, { group: group.name }).children(group.name),
                  group.choices.map(({ id, name }) => DropdownMenuRadioItem(h, menu, { value: id }).children(name)),
                ),
              ]),
            ),
          ),
        ),
    });
  };
  const { t } = options;
  return [
    menu("model", t("ui.model.model"), { trigger: "ml-auto min-w-0 shrink", content: "w-48" }, options.providers.map(({ models, name }) => ({ name, choices: models }))),
    menu("effort", t("ui.model.effort"), { content: "w-36" }, [{ name: t("ui.model.effort"), choices: options.efforts }]),
  ];
};
