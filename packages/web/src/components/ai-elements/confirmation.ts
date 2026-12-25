import type { Html } from "effect/ui/html";
import { type IconNode, Terminal } from "lucide";
import { Icon } from "../../lib/ui.ts";
import { Button } from "../ui/button.ts";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "../ui/item.ts";

/** Asks before a tool runs. It is a prompt, not activity, so draw it outside `Trace`. */
export const Confirmation = <M>(
  h: Html.H<M>,
  options: {
    readonly title: string;
    readonly description: string;
    readonly onAnswer: (approved: boolean) => M;
    readonly icon?: IconNode;
  },
) =>
  Item(h, { variant: "outline", size: "sm" }).children(
    ItemMedia(h, { variant: "icon" }).children(Icon(h, options.icon ?? Terminal)),
    ItemContent(h).children(ItemTitle(h).children(options.title), ItemDescription(h).children(options.description)),
    ItemActions(h).children(
      Button(h, { size: "sm", variant: "outline", onPress: options.onAnswer(false) }).children("Deny"),
      Button(h, { size: "sm", onPress: options.onAnswer(true) }).children("Approve"),
    ),
  );
