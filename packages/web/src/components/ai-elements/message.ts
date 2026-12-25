import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";
import { cn, Icon, popupEvents, type Slot } from "../../lib/ui.ts";
import { Bubble, BubbleContent } from "../ui/bubble.ts";
import { Button } from "../ui/button.ts";
import { Message, MessageContent } from "../ui/message.ts";
import { Tooltip, TooltipContent, tooltipProps, TooltipTrigger } from "../ui/tooltip.ts";

/** The reader's turn. `footer` takes a `MessageFooter` with its actions. */
export const UserMessage = <M>(h: Html.H<M>, options: { readonly text: string; readonly footer?: Slot<M>; readonly class?: string }) =>
  Message(h, { align: "end" }).children(
    MessageContent(h, { class: options.class }).children(
      Bubble(h, { align: "end", variant: "muted" }).children(BubbleContent(h).children(options.text)),
      options.footer,
    ),
  );

/** The agent's turn. */
export const AssistantMessage = <M>(h: Html.H<M>, options: { readonly class?: string; readonly children: Slot<M> }) =>
  Message(h).children(MessageContent(h, { class: options.class ?? "gap-4" }).children(options.children));

/** An icon button under a turn, named by its tooltip. */
export const MessageAction = <M>(
  h: Html.H<M>,
  options: {
    /** Tells it from the page's other actions. */
    readonly id: string;
    readonly label: string;
    readonly icon: IconNode;
    readonly open: boolean;
    readonly onOpenChange: (open: boolean) => M;
    readonly onPress?: M;
    /** Makes it a toggle. */
    readonly pressed?: boolean;
  },
) => {
  const { label, pressed } = options;
  const { RequestedClose, RequestedOpen } = popupEvents(options.onOpenChange);
  return Tooltip(h, {
    key: options.id,
    props: { ...tooltipProps, open: options.open },
    onEmit: { RequestedClose, RequestedOpen },
    view: (tooltip) =>
      h.div.children(
        TooltipTrigger(h, tooltip, Button(h, { variant: "ghost", size: "icon-sm", onPress: options.onPress }))
          .attrs({ "aria-label": label, "aria-pressed": pressed === undefined ? undefined : pressed ? "true" : "false" })
          .children(Icon(h, options.icon, { class: cn(pressed && "fill-current") })),
        TooltipContent(h, tooltip).children(h.p.children(label)),
      ),
  });
};
