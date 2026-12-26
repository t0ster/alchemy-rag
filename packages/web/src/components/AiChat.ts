import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import {
  Check, CircleAlert, Copy, FileText, MessageCircleDashed, Pencil, RefreshCcw, SquarePen, Terminal,
} from "lucide";
import { AssistantMessage, MessageAction, UserMessage } from "./ui/ai-elements/message.ts";
import { promptGroupClass, PromptInput, promptTextarea } from "./ui/ai-elements/prompt-input.ts";
import { Reasoning } from "./ui/ai-elements/reasoning.ts";
import { Suggestions } from "./ui/ai-elements/suggestion.ts";
import { type CommandPart, Tool } from "./ui/ai-elements/tool.ts";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "./ui/alert.ts";
import { Attachment, AttachmentContent, AttachmentMedia, AttachmentTitle } from "./ui/attachment.ts";
import { Button } from "./ui/button.ts";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty.ts";
import { InputGroup, InputGroupAddon, InputGroupButton } from "./ui/input-group.ts";
import { type ChatMessage, type ChatPart, dataParts, messageText } from "./ui/lib/chat.ts";
import { Markdown } from "./ui/lib/markdown.ts";
import { row, type Rows } from "./ui/lib/trace-rows.ts";
import { Icon, type Slot } from "./ui/lib/ui.ts";
import { MessageFooter } from "./ui/message.ts";
import {
  Sidebar, SidebarContent, type SidebarControl, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "./ui/sidebar.ts";
import { Spinner } from "./ui/spinner.ts";
import { Trace } from "./ui/trace.ts";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, type MessageScrollerControl, MessageScrollerItem, MessageScrollerViewport,
} from "./ui/message-scroller.ts";

// A chat with a coding agent: you ask, and the agent reads your code, runs
// commands and makes changes.

// A reply carries how it ended, as a data part: `stopped` when you stopped it,
// and `error`, with a `message`, when it failed.

/** A file you attached. A message carries it as a `file` data part. */
export interface AttachedFile {
  readonly id: string;
  readonly name: string;
}

/** A chat in the sidebar. */
export interface ChatSummary {
  readonly id: string;
  readonly title: string;
  /** The agent is writing a reply in it, open or not. */
  readonly answering: boolean;
}

/** The buttons under each message. */
export interface MessageActions<M> {
  /** The button whose tooltip shows, by its id. */
  readonly tip: string | null;
  readonly onTip: (tip: string | null) => M;
  /** The message whose text you copied a moment ago, by its id. */
  readonly copied: string | null;
  readonly onCopy: (message: ChatMessage) => M;
  /** Writes the last reply again: Retry under it, and Try again when it failed. */
  readonly onRetry: M;
  /** Your message you are changing, and its new text. Sending it drops the messages after it. */
  readonly editing: { readonly id: string; readonly text: string } | null;
  readonly onEdit: (message: ChatMessage) => M;
  readonly onEditText: (text: string) => M;
  readonly onCancelEdit: M;
  readonly onSendEdit: M;
}

export interface AiChatOptions<M> {
  /** The texts, in the page's language. */
  readonly t: Texts;
  readonly sidebar: SidebarControl<M>;
  /** Your chats, newest first. */
  readonly chats: ReadonlyArray<ChatSummary>;
  /** The open chat, by its id. `null` is a new chat, not sent yet. */
  readonly current: string | null;
  readonly onOpenChat: (id: string) => M;
  /** The open chat's name, in the header. */
  readonly title: string;
  readonly messages: ReadonlyArray<ChatMessage>;
  /** The agent is writing a reply. */
  readonly answering: boolean;
  /** `message` is the reply the agent is writing. */
  readonly streaming: (message: ChatMessage) => boolean;
  /** Which of the agent's steps are open. */
  readonly rows: Rows<M>;
  readonly actions: MessageActions<M>;
  readonly scroller: MessageScrollerControl<M>;
  /** Messages you send in one click: tasks in a new chat, and what to ask next after a reply. */
  readonly suggestions: ReadonlyArray<string>;
  readonly onSuggestion: (text: string) => M;
  readonly onNewChat: M;
  /** What is in the box, not sent yet. */
  readonly draft: string;
  readonly onDraft: (draft: string) => M;
  /** Sent by the button, and by Enter without Shift, when the box has more than spaces in it. */
  readonly onSend: M;
  /** While the agent answers, the send button stops it. What it wrote stays. */
  readonly onStop: M;
  /** Go with the next message. */
  readonly files: ReadonlyArray<AttachedFile>;
  readonly onAttach: M;
  readonly onRemove: (id: string) => M;
  /** Goes between the attach and the send button: the model picker. */
  readonly models?: Slot<M>;
}

export const AiChat = <M>(h: Html.H<M>, options: AiChatOptions<M>) => {
  const { answering, draft, messages, sidebar, suggestions, t } = options;
  const canSend = draft.trim() !== "" && !answering;
  return SidebarProvider(h, sidebar, { class: "h-svh" }).children(
    Chats(h, options),
    SidebarInset(h, { class: "h-svh min-w-0" }).children(
      h.header.class("flex h-12 shrink-0 items-center gap-2 px-4").children(
        SidebarTrigger(h, sidebar, { class: "-ml-1", t }),
        h.h1.class("min-w-0 flex-1 truncate text-sm font-medium").children(options.title),
        // The sidebar has it, while it is open beside the chat.
        (!sidebar.state.open || sidebar.state.isMobile) &&
          Button(h, { variant: "ghost", size: "icon-sm", onPress: options.onNewChat })
            .attr("aria-label", t("aiChat.newChat"))
            .children(Icon(h, SquarePen)),
      ),
      h.div.class("min-h-0 flex-1").children(messages.length === 0 ? NewChat(h, t) : Thread(h, options)),
      h.div.class("mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-3 px-4 pb-4").children(
        !answering && suggestions.length > 0 && Suggestions(h, { suggestions, onSelect: options.onSuggestion }),
        PromptInput(h, {
          t,
          placeholder: t("aiChat.placeholder"),
          value: draft,
          onUpdate: options.onDraft,
          canSend,
          // Enter in an empty box only puts back the same draft, so that it sends nothing and starts no new line.
          onSubmit: canSend ? options.onSend : options.onDraft(draft),
          ...(answering ? { onStop: options.onStop } : {}),
          files: options.files,
          onAttach: options.onAttach,
          onRemove: options.onRemove,
          children: options.models,
        }),
      ),
    ),
  );
};

/** The sidebar: New chat, and your chats to switch between. On a phone it opens over the chat. */
const Chats = <M>(h: Html.H<M>, options: AiChatOptions<M>) => {
  const { chats, current, t } = options;
  return Sidebar(h, options.sidebar, { t }).children(
    SidebarHeader(h).children(
      SidebarMenu(h).children(
        SidebarMenuItem(h).children(
          SidebarMenuButton(h, { element: h.button.attr("type", "button").on("click", options.onNewChat) }).children(
            Icon(h, SquarePen),
            h.span(t("aiChat.newChat")),
          ),
        ),
      ),
    ),
    SidebarContent(h).children(
      SidebarGroup(h).children(
        SidebarGroupLabel(h).children(t("aiChat.chats")),
        SidebarGroupContent(h).children(
          chats.length === 0
            ? h.p.class("px-2 text-sm text-muted-foreground").children(t("aiChat.noChats"))
            : SidebarMenu(h).children(
                chats.map((chat) =>
                  SidebarMenuItem(h).key(chat.id).children(
                    SidebarMenuButton(h, {
                      isActive: chat.id === current,
                      // Room for the spinner, so a long title ends before it.
                      class: chat.answering ? "pr-8" : undefined,
                      element: h.button
                        .attrs({ type: "button", "aria-current": chat.id === current ? "true" : undefined })
                        .on("click", options.onOpenChat(chat.id)),
                    }).children(h.span(chat.title)),
                    chat.answering && SidebarMenuBadge(h).children(Spinner(h, { label: t("aiChat.answering"), class: "size-3.5" })),
                  ),
                ),
              ),
        ),
      ),
    ),
  );
};

const NewChat = <M>(h: Html.H<M>, t: Texts) =>
  Empty(h, { class: "h-full" }).key("new").children(
    EmptyHeader(h).children(
      EmptyMedia(h, { variant: "icon" }).children(Icon(h, MessageCircleDashed)),
      EmptyTitle(h).children(t("aiChat.emptyTitle")),
      EmptyDescription(h).children(t("aiChat.emptyDescription")),
    ),
  );

/** The messages. A message you send scrolls to the top, and the reply follows it while you are at the end. */
const Thread = <M>(h: Html.H<M>, options: AiChatOptions<M>) => {
  const { answering, messages, scroller, t } = options;
  const waiting = answering && messages.at(-1)?.role === "user";
  // A chat you open starts at its end.
  return MessageScroller(h, scroller).key(`thread-${options.current}`).children(
    MessageScrollerViewport(h).attr("aria-label", t("ui.scroller.messages")).children(
      MessageScrollerContent(h, { class: "mx-auto w-full max-w-3xl gap-8 px-4 py-6" }).attr("aria-busy", answering ? "true" : "false").children(
        messages.map((message, index) =>
          message.role === "user"
            ? MessageScrollerItem(h, {
                scrollAnchor: true,
                class: "animate-in duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] fade-in-0 slide-in-from-bottom-2.5 motion-reduce:animate-none",
              }).key(message.id).children(YourMessage(h, message, options.actions, t))
            : MessageScrollerItem(h).key(message.id).children(
                Reply(h, message, { ...options, streaming: options.streaming(message), last: index === messages.length - 1 }),
              ),
        ),
        // Until the reply's first part arrives.
        waiting && MessageScrollerItem(h).key("waiting").children(AssistantMessage(h, { children: Working(h, t) })),
      ),
    ),
    MessageScrollerButton(h, scroller, { t }),
  );
};

/** What a button under a message needs for its tooltip. */
const tooltip = <M>(actions: MessageActions<M>, id: string) => ({
  id,
  open: actions.tip === id,
  onOpenChange: (open: boolean) => actions.onTip(open ? id : actions.tip === id ? null : actions.tip),
});

const CopyAction = <M>(h: Html.H<M>, message: ChatMessage, actions: MessageActions<M>, t: Texts) => {
  const copied = actions.copied === message.id;
  return MessageAction(h, {
    ...tooltip(actions, `${message.id}/copy`),
    label: t(copied ? "ui.copied" : "ui.copy"),
    icon: copied ? Check : Copy,
    onPress: actions.onCopy(message),
  });
};

const YourMessage = <M>(h: Html.H<M>, message: ChatMessage, actions: MessageActions<M>, t: Texts) => {
  const files = dataParts<{ readonly name: string }>(message, "file");
  const editing = actions.editing?.id === message.id ? actions.editing : null;
  return h.div.class("flex flex-col items-end gap-2").children(
    files.length > 0 &&
      h.div.class("flex flex-wrap justify-end gap-2").children(
        files.map((file) =>
          Attachment(h, { size: "sm" }).key(file.id).children(
            AttachmentMedia(h).children(Icon(h, FileText)),
            AttachmentContent(h).children(AttachmentTitle(h).children(file.data.name)),
          ),
        ),
      ),
    editing === null
      ? UserMessage(h, {
          text: messageText(message),
          class: "gap-2",
          footer: MessageFooter(h).children(
            CopyAction(h, message, actions, t),
            MessageAction(h, { ...tooltip(actions, `${message.id}/edit`), label: t("aiChat.edit"), icon: Pencil, onPress: actions.onEdit(message) }),
          ),
        })
      : EditMessage(h, editing.text, actions, t),
  );
};

/** Your message, open to change in place. */
const EditMessage = <M>(h: Html.H<M>, text: string, actions: MessageActions<M>, t: Texts) => {
  const canSend = text.trim() !== "";
  // As in the box below: Enter with nothing to send puts back the same text.
  const send = canSend ? actions.onSendEdit : actions.onEditText(text);
  return h.form.class("w-full max-w-[80%]").on("submit", send).children(
    InputGroup(h, { class: promptGroupClass }).children(
      promptTextarea(h, { t, value: text, onUpdate: actions.onEditText, onSubmit: send, placeholder: t("aiChat.yourMessage"), class: "min-h-14 p-3" })
        .attr("aria-label", t("aiChat.yourMessage")),
      InputGroupAddon(h, { align: "block-end", class: "justify-end gap-2" }).children(
        InputGroupButton(h, { type: "button", size: "sm", variant: "ghost", onPress: actions.onCancelEdit }).children(t("aiChat.cancel")),
        InputGroupButton(h, { type: "submit", size: "sm", variant: "default", disabled: !canSend }).children(t("ui.prompt.send")),
      ),
    ),
  );
};

/** A command that hasn't finished, or thinking still being written. */
const running = (part: ChatPart) => (part.type === "tool" && part.state === "input-available") || (part.type === "reasoning" && part.state === "streaming");

/** What the agent did before it answered: its thinking, and the commands it ran. */
const Steps = <M>(
  h: Html.H<M>,
  message: ChatMessage,
  options: { readonly t: Texts; readonly streaming: boolean; readonly stopped: boolean; readonly rows: Rows<M> },
) => {
  const { rows, stopped, streaming, t } = options;
  const steps = message.parts.flatMap((part, index) => {
    const id = `${message.id}/${index}`;
    if (part.type === "reasoning") return [Reasoning(h, { t, id, text: part.text, running: streaming && part.state === "streaming", rows })];
    if (part.type !== "tool") return [];
    const command = part as CommandPart;
    // A command you stopped didn't fail.
    return [
      stopped && command.state === "input-available"
        ? row(h, { icon: Terminal, title: t("ui.command.stopped", { command: command.input.command }) })
        : Tool(h, { t, id, part: command, streaming, rows }),
    ];
  });
  return steps.length > 0 && Trace(h).children(steps);
};

const Reply = <M>(
  h: Html.H<M>,
  message: ChatMessage,
  options: { readonly t: Texts; readonly streaming: boolean; readonly last: boolean; readonly rows: Rows<M>; readonly actions: MessageActions<M> },
) => {
  const { actions, streaming, t } = options;
  const text = messageText(message);
  const stopped = dataParts(message, "stopped").length > 0;
  const [failure] = dataParts<{ readonly message: string }>(message, "error");
  return AssistantMessage(h, {
    class: "gap-3",
    children: [
      Steps(h, message, { t, streaming, stopped, rows: options.rows }),
      text !== "" && Markdown(h, { text, id: message.id }),
      // Between the steps, before the answer.
      streaming && text === "" && !message.parts.some(running) && Working(h, t),
      stopped && h.p.class("text-sm text-muted-foreground").children(t("aiChat.stopped")),
      failure !== undefined &&
        Alert(h, { variant: "destructive" }).children(
          Icon(h, CircleAlert),
          AlertTitle(h).children(t("aiChat.failed")),
          AlertDescription(h).children(failure.data.message),
          AlertAction(h).children(Button(h, { variant: "outline", size: "sm", onPress: actions.onRetry }).children(t("aiChat.tryAgain"))),
        ),
      !streaming &&
        failure === undefined &&
        MessageFooter(h, { class: "px-0" }).children(
          CopyAction(h, message, actions, t),
          options.last && MessageAction(h, { ...tooltip(actions, `${message.id}/retry`), label: t("aiChat.retry"), icon: RefreshCcw, onPress: actions.onRetry }),
        ),
    ],
  });
};

const Working = <M>(h: Html.H<M>, t: Texts) => h.p.class("shimmer w-fit text-sm text-muted-foreground").children(t("aiChat.working"));
