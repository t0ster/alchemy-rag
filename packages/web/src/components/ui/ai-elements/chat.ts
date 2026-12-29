import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { MessageCircleDashed } from "lucide";
import type { ChatMessage, ToolPart } from "../lib/chat.ts";
import { messageText } from "../lib/chat.ts";
import type { Rows } from "../lib/trace-rows.ts";
import { Icon } from "../lib/ui.ts";
import { Markdown } from "../lib/markdown.ts";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../empty.ts";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, type MessageScrollerControl, MessageScrollerItem, MessageScrollerSpacer, MessageScrollerViewport,
} from "../message-scroller.ts";
import { Trace } from "../trace.ts";
import { AssistantMessage, UserMessage } from "./message.ts";
import { Reasoning } from "./reasoning.ts";
import { RunCommandTool } from "./run-command.tool.ts";

/** The agent's thinking and its tool calls, in the order they came. */
export const Steps = <M>(
  h: Html.H<M>,
  options: { readonly t: Texts; readonly message: ChatMessage; readonly streaming: boolean; readonly rows: Rows<M> },
) => {
  const { message, rows, streaming, t } = options;
  const steps = message.parts.flatMap((part, index) => {
    const id = `${message.id}/${index}`;
    return part.type === "reasoning"
      ? [Reasoning(h, { t, id, text: part.text, running: streaming && part.state === "streaming", rows })]
      : part.type === "tool"
        ? [RunCommandTool(h, { t, id, part: part as ToolPart, streaming, rows })]
        : [];
  });
  return steps.length > 0 && Trace(h).children(steps);
};

/** The thread. It keeps the reader's place while the reply streams. */
export const Chat = <M>(
  h: Html.H<M>,
  options: {
    /** The texts, in the page's language. */
    readonly t: Texts;
    readonly messages: ReadonlyArray<ChatMessage>;
    readonly busy: boolean;
    readonly streaming: (message: ChatMessage) => boolean;
    readonly rows: Rows<M>;
    readonly scroller: MessageScrollerControl<M>;
  },
) => {
  const { busy, messages, rows, scroller, t } = options;
  if (messages.length === 0) {
    return Empty(h, { class: "h-full" }).key("empty").children(
      EmptyHeader(h).children(
        EmptyMedia(h, { variant: "icon" }).children(Icon(h, MessageCircleDashed)),
        EmptyTitle(h).children("What should we build?"),
        EmptyDescription(h).children("The agent can read your code, run commands and make changes. Press send to start."),
      ),
    );
  }
  return MessageScroller(h, scroller).key("thread").children(
    MessageScrollerViewport(h).attr("aria-label", t("ui.scroller.messages")).children(
      MessageScrollerContent(h, { class: "gap-6 px-8 py-0" }).attr("aria-busy", busy ? "true" : "false").children(
        messages.map((message) => {
          const text = messageText(message);
          return message.role === "user"
            ? MessageScrollerItem(h, {
                messageId: message.id,
                scrollAnchor: true,
                class: "animate-in duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] fade-in-0 slide-in-from-bottom-2.5 motion-reduce:animate-none",
              }).key(message.id).children(UserMessage(h, { text }))
            : MessageScrollerItem(h, { messageId: message.id }).key(message.id).children(
                AssistantMessage(h, {
                  class: "gap-3",
                  children: [Steps(h, { t, message, streaming: options.streaming(message), rows }), text && Markdown(h, { text, id: message.id })],
                }),
              );
        }),
        MessageScrollerSpacer(h),
      ),
    ),
    MessageScrollerButton(h, scroller, { t }),
  );
};
