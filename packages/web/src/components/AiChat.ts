import type { SessionCompaction } from "@alchemy.run/ai/Session";
import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import {
  Check, CircleAlert, Copy, FileText, MessageCircleDashed, Pencil, RefreshCcw, Terminal,
} from "lucide";
import { Checkpoint } from "./ui/ai-elements/checkpoint.ts";
import { Context, type ContextUsage } from "./ui/ai-elements/context.ts";
import { SearchDocumentsTool } from "./ui/ai-elements/search-documents.tool.ts";
import { InlineCitation } from "./ui/ai-elements/inline-citation.ts";
import { AssistantMessage, MessageAction, UserMessage } from "./ui/ai-elements/message.ts";
import { promptGroupClass, PromptInput, promptTextarea } from "./ui/ai-elements/prompt-input.ts";
import { Reasoning } from "./ui/ai-elements/reasoning.ts";
import { Sources, sourcesOf } from "./ui/ai-elements/sources.ts";
import { Suggestions } from "./ui/ai-elements/suggestion.ts";
import { RunCommandTool } from "./ui/ai-elements/run-command.tool.ts";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "./ui/alert.ts";
import { Attachment, AttachmentContent, AttachmentMedia, AttachmentTitle } from "./ui/attachment.ts";
import { Button } from "./ui/button.ts";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty.ts";
import { InputGroup, InputGroupAddon, InputGroupButton } from "./ui/input-group.ts";
import { type ChatMessage, type ChatPart, dataParts, messageText } from "./ui/lib/chat.ts";
import { Markdown } from "./ui/lib/markdown.ts";
import { row, type Rows } from "./ui/lib/trace-rows.ts";
import { type Child, Icon, type Slot } from "./ui/lib/ui.ts";
import { MessageFooter } from "./ui/message.ts";
import { Trace } from "./ui/trace.ts";
import { Frame, type FrameOptions } from "./Frame.ts";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, type MessageScrollerControl, MessageScrollerItem, MessageScrollerSpacer, MessageScrollerViewport,
} from "./ui/message-scroller.ts";

// A reply carries how it ended, as a data part: `stopped` when you stopped it,
// and `error`, with a `message`, when it failed.

/** A file you attached. A message carries it as a `file` data part. */
export interface AttachedFile {
  readonly id: string;
  readonly name: string;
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
  readonly onRetry?: M;
  readonly edit?: EditActions<M>;
}

interface EditActions<M> {
  /** Your message you are changing, and its new text. Sending it drops the messages after it. */
  readonly editing: { readonly id: string; readonly text: string } | null;
  readonly onEdit: (message: ChatMessage) => M;
  readonly onEditText: (text: string) => M;
  readonly onCancelEdit: M;
  readonly onSendEdit: M;
}

interface ConversationOptions<M> {
  /** The texts, in the page's language. */
  readonly t: Texts;
  readonly empty?: Slot<M>;
  readonly notice?: Slot<M>;
  readonly placeholder?: string;
  readonly waitingLabel: string;
  readonly disabled?: boolean;
  readonly current: string | null;
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly anchorIndex: number | null;
  /** The agent is writing a reply. */
  readonly answering: boolean;
  readonly allowQueue?: boolean;
  /** `message` is the reply the agent is writing. */
  readonly streaming: (message: ChatMessage) => boolean;
  /** Which of the agent's steps are open. */
  readonly rows?: Rows<M> | undefined;
  readonly actions: MessageActions<M>;
  readonly scroller: MessageScrollerControl<M>;
  /** Messages you send in one click: tasks in a new chat, and what to ask next after a reply. */
  readonly suggestions?: ReadonlyArray<string>;
  readonly onSuggestion?: (text: string) => M;
  /** What is in the box, not sent yet. */
  readonly draft: string;
  readonly onDraft: (draft: string) => M;
  /** Sent by the button, and by Enter without Shift, when the box has more than spaces in it. */
  readonly onSend: M;
  /** While the agent answers, the send button stops it. What it wrote stays. */
  readonly onStop: M;
  /** Go with the next message. */
  readonly files?: ReadonlyArray<AttachedFile>;
  readonly onAttach?: M;
  readonly onRemove?: (id: string) => M;
  /** The session reports context usage once the model has answered. */
  readonly context?: { readonly usage: ContextUsage; readonly open: boolean; readonly onOpenChange: (open: boolean) => M } | undefined;
  /** Goes between the attach and the send button: the model picker. */
  readonly models?: ReadonlyArray<Child<M>>;
}

/** The standalone gallery includes the same frame the app uses around its pages. */
export const AiChat = <M>(h: Html.H<M>, options: FrameOptions<M> & ConversationOptions<M>) =>
  Frame(h, options, Conversation(h, options));

export const Conversation = <M>(h: Html.H<M>, options: ConversationOptions<M>) => {
  const { answering, draft, messages, suggestions, t } = options;
  const canSend = draft.trim() !== "" && (!answering || options.allowQueue === true) && !options.disabled;

  return h.div.class("contents").children(
    h.div.class("min-h-0 flex-1").children(messages.length === 0 ? options.empty ?? NewChat(h, t) : Thread(h, options)),
    h.div.class("mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-3 px-4 pb-4").children(
      options.notice,
      !answering && suggestions && suggestions.length > 0 && options.onSuggestion &&
        Suggestions(h, { suggestions, onSelect: options.onSuggestion }),
      PromptInput(h, {
        t,
        placeholder: options.placeholder ?? t("aiChat.placeholder"),
        value: draft,
        onUpdate: options.onDraft,
        canSend,
        // Enter in an empty box only puts back the same draft, so that it sends nothing and starts no new line.
        onSubmit: canSend ? options.onSend : options.onDraft(draft),
        ...(answering ? { onStop: options.onStop } : {}),
        ...(options.files && { files: options.files }),
        ...(options.onAttach !== undefined && { onAttach: options.onAttach }),
        ...(options.onRemove && { onRemove: options.onRemove }),
        children: [...(options.models ?? []), options.context && Context(h, { t, ...options.context })],
      }),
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
const Thread = <M>(h: Html.H<M>, options: ConversationOptions<M>) => {
  const { answering, messages, scroller, t } = options;
  const waiting = answering && messages.at(-1)?.role === "user";
  // A chat you open starts at its end.
  return MessageScroller(h, scroller).key(`thread-${options.current}`).children(
    MessageScrollerViewport(h).attr("aria-label", t("ui.scroller.messages")).children(
      MessageScrollerContent(h, { class: "mx-auto w-full max-w-3xl gap-8 px-4 py-6" }).attr("aria-busy", answering ? "true" : "false").children(
        messages.map((message, index) =>
          message.role === "user"
            ? MessageScrollerItem(h, {
                messageId: message.id,
                scrollAnchor: index === options.anchorIndex,
                class: "animate-in duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] fade-in-0 slide-in-from-bottom-2.5 motion-reduce:animate-none",
              }).key(message.id).children(YourMessage(h, message, options.actions, t))
            : MessageScrollerItem(h, { messageId: message.id }).key(message.id).children(
                Reply(h, message, { ...options, streaming: options.streaming(message), last: index === messages.length - 1 }),
              ),
        ),
        // Until the reply's first part arrives.
        waiting && MessageScrollerItem(h).key("waiting").children(AssistantMessage(h, { children: Working(h, options.waitingLabel) })),
        MessageScrollerSpacer(h),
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
  const edit = actions.edit;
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
    edit?.editing?.id !== message.id
      ? UserMessage(h, {
          text: messageText(message),
          class: "gap-2",
          footer: MessageFooter(h).children(
            CopyAction(h, message, actions, t),
            edit && MessageAction(h, { ...tooltip(actions, `${message.id}/edit`), label: t("aiChat.edit"), icon: Pencil, onPress: edit.onEdit(message) }),
          ),
        })
      : EditMessage(h, edit.editing.text, edit, t),
  );
};

/** Your message, open to change in place. */
const EditMessage = <M>(h: Html.H<M>, text: string, actions: EditActions<M>, t: Texts) => {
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

/** A tool call that hasn't finished, or thinking still being written. */
const running = (part: ChatPart) => (part.type === "tool" && part.state === "input-available") || (part.type === "reasoning" && part.state === "streaming");

/** The reasoning and tool calls that preceded the answer. */
const Steps = <M>(
  h: Html.H<M>,
  message: ChatMessage,
  options: { readonly t: Texts; readonly streaming: boolean; readonly stopped: boolean; readonly rows?: Rows<M> | undefined },
) => {
  const { rows, stopped, streaming, t } = options;
  if (!rows) return false;
  const steps = message.parts.flatMap((part, index) => {
    const id = `${message.id}/${index}`;
    if (part.type === "reasoning") return [Reasoning(h, { t, id, text: part.text, running: streaming && part.state === "streaming", rows })];
    if (part.type !== "tool") return [];

    switch (part.name) {
      case "searchDocuments":
        return [SearchDocumentsTool(h, { id, part, streaming, rows })];
      case "runCommand":
        if (stopped && part.state === "input-available") {
          return [row(h, { icon: Terminal, title: t("ui.command.stopped", { command: part.input.command }) })];
        }
        return [RunCommandTool(h, { t, id, part, streaming, rows })];
      default:
        return [];
    }
  });
  return steps.length > 0 && Trace(h).children(steps);
};

const Reply = <M>(
  h: Html.H<M>,
  message: ChatMessage,
  options: { readonly t: Texts; readonly streaming: boolean; readonly last: boolean; readonly waitingLabel: string; readonly rows?: Rows<M> | undefined; readonly actions: MessageActions<M> },
) => {
  const { actions, streaming, t } = options;
  const text = messageText(message);
  const sources = sourcesOf(message);
  const { rows } = options;
  const stopped = dataParts(message, "stopped").length > 0;
  const [compaction] = dataParts<SessionCompaction | { readonly status: "done" }>(message, "compaction");
  const compacting = streaming && compaction?.data.status === "in_progress";
  const [failure] = dataParts<{ readonly message: string }>(message, "error");
  return AssistantMessage(h, {
    class: "gap-3",
    children: [
      compacting && Checkpoint(h, { label: t("chat.compacting") }),
      streaming && compaction?.data.status === "failed" &&
        Checkpoint(h, { label: compaction.data.error || t("chat.compactionFailed") }),
      Steps(h, message, { t, streaming, stopped, rows: options.rows }),
      text !== "" && Markdown(h, {
        text: sources.reduce((answer, source) =>
          source.marker
            ? answer.replaceAll(source.marker, `[${source.label}](${source.url})`)
            : answer, text),
        id: message.id,
        renderLink: (href, children, id) => {
          const source = sources.find((source) => source.url === href);
          if (!source || !rows) {
            return href.startsWith("/api/documents/") ? h.span.children(children) : undefined;
          }

          return InlineCitation(h, {
            key: id,
            source: {
              ...source,
              ...(source.reference ? { label: `[${source.reference}]` } : {}),
              title: source.title ?? href,
              description: source.description ?? "",
            },
            open: rows.isOpen(id, false),
            onOpenChange: (open) => rows.toggle(id, open),
          });
        },
      }),
      rows && !streaming && sources.length > 0 && Sources(h, { id: `${message.id}/sources`, sources, rows }),
      // Between the steps, before the answer.
      streaming && !compacting && text === "" && !message.parts.some(running) && Working(h, options.waitingLabel),
      stopped && h.p.attr("role", "status").class("text-sm text-muted-foreground").children(t("aiChat.stopped")),
      failure !== undefined &&
        Alert(h, { variant: "destructive" }).children(
          Icon(h, CircleAlert),
          AlertTitle(h).children(t("aiChat.failed")),
          AlertDescription(h).children(failure.data.message),
          actions.onRetry !== undefined && AlertAction(h).children(Button(h, { variant: "outline", size: "sm", onPress: actions.onRetry }).children(t("aiChat.tryAgain"))),
        ),
      !streaming &&
        (!stopped || text !== "") &&
        failure === undefined &&
        MessageFooter(h, { class: "px-0" }).children(
          CopyAction(h, message, actions, t),
          options.last && actions.onRetry !== undefined && MessageAction(h, { ...tooltip(actions, `${message.id}/retry`), label: t("aiChat.retry"), icon: RefreshCcw, onPress: actions.onRetry }),
        ),
    ],
  });
};

const Working = <M>(h: Html.H<M>, label: string) => h.p.class("shimmer w-fit text-sm text-muted-foreground").children(label);
