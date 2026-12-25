import type { Html } from "effect/ui/html";
import { cn, type Styled, styled } from "../../lib/ui.ts";

export const MessageGroup = styled("div", "message-group", "flex min-w-0 flex-col gap-2");

export const Message = <M>(h: Html.H<M>, options: Styled & { readonly align?: "start" | "end" } = {}) =>
  h.div.attrs({ "data-slot": "message", "data-align": options.align ?? "start" }).class(cn("group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse", options.class));

export const MessageAvatar = styled("div", "message-avatar", "flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted group-has-data-[slot=message-footer]/message:-translate-y-8");
export const MessageContent = styled("div", "message-content", "flex w-full min-w-0 flex-col gap-2.5 wrap-break-word group-data-[align=end]/message:*:data-slot:self-end");
export const MessageHeader = styled("div", "message-header", "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0");
export const MessageFooter = styled("div", "message-footer", "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end");
