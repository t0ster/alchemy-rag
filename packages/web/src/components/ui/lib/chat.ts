import { Effect, Schema } from "effect";
import { Command, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Rows } from "./trace-rows.ts";

/** The parts of a message, shaped as the AI SDK's `UIMessage` parts. */
export interface TextPart { readonly type: "text"; readonly text: string }
export interface ReasoningPart { readonly type: "reasoning"; readonly text: string; readonly state: "streaming" | "done" }
export interface SourcePart {
  readonly type: "source-url";
  readonly marker?: string;
  readonly reference?: number;
  readonly url: string;
  readonly title?: string;
  readonly label?: string;
  readonly description?: string;
}
export interface DataPart<Data = any> { readonly type: "data"; readonly name: string; readonly id: string; readonly data: Data }
export interface ToolPart<Input = any, Output = any> {
  readonly type: "tool";
  readonly name: string;
  readonly id: string;
  readonly input: Input;
  readonly state: "input-available" | "approval-requested" | "approval-responded" | "output-available" | "output-error" | "output-denied";
  readonly output?: Output;
  /** More output follows. */
  readonly preliminary?: boolean;
  readonly errorText?: string;
  readonly approved?: boolean;
}
export type ChatPart = TextPart | ReasoningPart | SourcePart | DataPart | ToolPart;

export interface ChatMessage {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly parts: ReadonlyArray<ChatPart>;
}

export const messageText = (message: ChatMessage) =>
  message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");

export const toolParts = (message: ChatMessage, name: string) =>
  message.parts.filter((part): part is ToolPart => part.type === "tool" && part.name === name);

export const dataParts = <Data>(message: ChatMessage, name: string) =>
  message.parts.filter((part): part is DataPart<Data> => part.type === "data" && part.name === name);

/** What the assistant's message holds `after` ms from the frame before. */
export interface Frame { readonly after: number; readonly parts: ReadonlyArray<ChatPart> }

const chunkMs = 20;

/** Records an assistant's turn as frames. */
class Writer {
  readonly frames: Array<Frame> = [];
  private wait = 0;
  private parts: ReadonlyArray<ChatPart>;
  constructor(prior: ReadonlyArray<ChatPart> = []) {
    this.parts = prior;
  }
  private show(parts: ReadonlyArray<ChatPart>) {
    this.parts = parts;
    this.frames.push({ after: this.wait, parts });
    this.wait = 0;
  }
  private put(at: number, part: ChatPart) {
    this.show(at === this.parts.length ? [...this.parts, part] : this.parts.map((old, index) => (index === at ? part : old)));
  }
  private stream(text: string, delayMs: number, part: (text: string, done: boolean) => ChatPart) {
    const at = this.parts.length;
    const chunks = text.match(/\S+\s*|\s+/g) ?? [];
    chunks.forEach((_, index) => {
      this.wait += delayMs;
      this.put(at, part(chunks.slice(0, index + 1).join(""), false));
    });
    this.put(at, part(text, true));
  }
  sleep(ms: number) {
    this.wait += ms;
    return this;
  }
  text(text: string) {
    this.stream(text, chunkMs, (text) => ({ type: "text", text }));
  }
  reasoning(text: string, { delayMs = chunkMs }: { readonly delayMs?: number } = {}) {
    this.stream(text, delayMs, (text, done) => ({ type: "reasoning", text, state: done ? "done" : "streaming" }));
  }
  sourceUrl(source: Omit<SourcePart, "type">) {
    this.put(this.parts.length, { type: "source-url", ...source });
  }
  /** A part with the same name and id is replaced. */
  data(name: string, id: string, data: unknown) {
    const at = this.parts.findIndex((part) => part.type === "data" && part.name === name && part.id === id);
    this.put(at === -1 ? this.parts.length : at, { type: "data", name, id, data });
    return this;
  }
  tool(name: string, options: { readonly input: unknown; readonly needsApproval?: boolean; readonly output?: unknown }) {
    const at = this.parts.length;
    const part: ToolPart = { type: "tool", name, id: `${name}-${at}`, input: options.input, state: "input-available" };
    this.put(at, options.needsApproval ? { ...part, output: options.output, state: "approval-requested" } : part);
    const tool = {
      sleep: (ms: number) => (this.sleep(ms), tool),
      output: (output: unknown, { preliminary = false } = {}) => (this.put(at, { ...part, state: "output-available", output, preliminary }), tool),
      error: (errorText: string) => (this.put(at, { ...part, state: "output-error", errorText }), tool),
    };
    return tool;
  }
  /** Runs or drops the call that waited for an answer. */
  settle(approved: boolean) {
    this.sleep(400).show(
      this.parts.map((part) =>
        part.type === "tool" && part.state === "approval-requested"
          ? { ...part, approved, state: approved ? "output-available" : "output-denied" }
          : part,
      ),
    );
  }
}

type Write = (options: { readonly writer: Writer; readonly approved: boolean }) => void;
type Turn = { readonly user: string } | { readonly sleep: number; readonly write: Write };

/**
 * A scripted conversation, after shadcn's `createChat`. It stands in for a
 * model: `frames` is what a turn's answer looks like as it streams.
 */
export class Chat {
  private readonly turns: ReadonlyArray<Turn>;
  private readonly pause: number;
  private readonly recorded = new Map<string, ReadonlyArray<Frame>>();
  constructor(turns: ReadonlyArray<Turn> = [], pause = 0) {
    this.turns = turns;
    this.pause = pause;
  }
  user(text: string) {
    return new Chat([...this.turns, { user: text }]);
  }
  /** Waits before the next answer. */
  sleep(ms: number) {
    return new Chat(this.turns, ms);
  }
  /** Two answers in a row are one message, the second written after an approval. */
  assistant(write: Write) {
    return new Chat([...this.turns, { sleep: this.pause, write }]);
  }
  private isAnswer(turn: number) {
    const at = this.turns[turn];
    return at !== undefined && "write" in at;
  }
  /** The first of the answers that `turn` belongs to: it names the message. */
  private start(turn: number): number {
    return this.isAnswer(turn - 1) ? this.start(turn - 1) : turn;
  }
  answerId(turn: number) {
    return `turn-${this.start(turn)}`;
  }
  frames(turn: number, approved: boolean): ReadonlyArray<Frame> {
    const key = `${turn}:${approved}`;
    const found = this.recorded.get(key);
    if (found !== undefined) return found;
    const script = this.turns[turn];
    if (script === undefined || "user" in script) return [];
    const resumes = this.isAnswer(turn - 1);
    const writer = new Writer(resumes ? this.frames(turn - 1, approved).at(-1)?.parts : []);
    if (resumes) writer.settle(approved);
    script.write({ writer: writer.sleep(script.sleep), approved });
    this.recorded.set(key, writer.frames);
    return writer.frames;
  }
  /** The conversation after its first `count` turns. */
  get(count = this.turns.length): ReadonlyArray<ChatMessage> {
    return this.turns.slice(0, count).flatMap((turn, index): ReadonlyArray<ChatMessage> => {
      if ("user" in turn) return [{ id: `turn-${index}`, role: "user", parts: [{ type: "text", text: turn.user }] }];
      if (this.isAnswer(index + 1) && index + 1 < count) return [];
      return [{ id: this.answerId(index), role: "assistant", parts: this.frames(index, true).at(-1)?.parts ?? [] }];
    });
  }
  /** The next scripted message of the reader, if the script goes on. */
  next(messages: ReadonlyArray<ChatMessage>): ChatMessage | undefined {
    const last = Math.max(-1, ...messages.map((message) => this.turnOf(message.id)));
    return this.get().find((message) => message.role === "user" && this.turnOf(message.id) > last);
  }
  turnOf(id: string) {
    return Number(/^turn-(\d+)$/.exec(id)?.[1] ?? -1);
  }
  /** The turn that carries on from an answer, once its approval is settled. */
  resume(id: string) {
    let turn = this.turnOf(id);
    while (this.isAnswer(turn + 1)) turn++;
    return turn;
  }
}

/** The answer to a message that isn't in the script. */
const fallbackFrames = (text: string) => {
  const writer = new Writer();
  writer.sleep(400).text(text);
  return writer.frames;
};

const Run = Schema.Struct({ turn: Schema.Number, at: Schema.Number, approved: Schema.Boolean, id: Schema.String });

const ChatDemoMessage = UiSchema.TaggedEnum({
  Sent: { messages: Schema.Any, message: Schema.Any },
  AdvancedReply: {},
  AnsweredApproval: { approved: Schema.Boolean },
  Replaced: { messages: Schema.Any },
  ToggledRow: { id: Schema.String, open: Schema.Boolean },
  Patched: { patch: Schema.Any },
});
type ChatDemoMessage = typeof ChatDemoMessage.Type;

const WaitForReply = Command.make("WaitForReply", { args: { ms: Schema.Number }, mode: "switch" }, ({ ms }) =>
  Effect.as(Effect.sleep(ms), ChatDemoMessage.AdvancedReply()),
);

export interface ChatApi<M, Extra> {
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly busy: boolean;
  /** Whether `message` is being written. */
  readonly streaming: (message: ChatMessage) => boolean;
  /** Whether the transcript is the one the page opened with, so its rows may start open. */
  readonly settled: boolean;
  readonly next: ChatMessage | undefined;
  readonly rows: Rows<M>;
  readonly extra: Extra;
  /** Sends after `messages`, by default the ones shown. */
  readonly send: (message: ChatMessage, messages?: ReadonlyArray<ChatMessage>) => M;
  readonly type: (text: string) => M;
  readonly approve: (approved: boolean) => M;
  readonly replace: (messages: ReadonlyArray<ChatMessage>) => M;
  readonly patch: (patch: Partial<Extra>) => M;
}

/** A component that plays `chat`. A real app sends the reader's message to its server instead. */
export const chatDemo = <Extra extends object = {}>(
  name: string,
  options: {
    readonly chat: Chat;
    readonly messages?: ReadonlyArray<ChatMessage>;
    readonly fallback?: string;
    readonly extra?: Extra;
    readonly view: (h: Html.H<ChatDemoMessage>, api: ChatApi<ChatDemoMessage, Extra>) => View.Content<ChatDemoMessage, never>;
  },
) => {
  const { chat } = options;
  const initial = options.messages ?? chat.get();
  const fallback = fallbackFrames(options.fallback ?? "This demo only knows the scripted turns.");
  const framesOf = (run: typeof Run.Type) => (run.turn === -1 ? fallback : chat.frames(run.turn, run.approved));
  const wait = (run: typeof Run.Type) => WaitForReply.make({ ms: framesOf(run)[run.at]?.after ?? 0 });
  return Html.component({
    name: `${name}Demo`,
    model: Schema.Struct({
      messages: Schema.Any,
      run: Schema.NullOr(Run),
      settled: Schema.Boolean,
      open: Schema.Record(Schema.String, Schema.Boolean),
      extra: Schema.Any,
    }),
    message: ChatDemoMessage,
  }).make({
    init: () => ({ messages: initial, run: null, settled: true, open: {}, extra: options.extra ?? {} }),
    update: {
      Sent: ($, { message, messages }) => {
        const scripted = chat.turnOf(message.id);
        const turn = scripted === -1 ? -1 : scripted + 1;
        const run = { turn, at: 0, approved: false, id: turn === -1 ? `${message.id}-reply` : chat.answerId(turn) };
        return $.evolve({
          messages: [...messages, message],
          run,
          settled: false,
          ...(messages.length === 0 ? { open: {} } : {}),
        }).run(wait(run));
      },
      AdvancedReply: ($) => {
        const { messages, run } = $.model;
        if (run === null) return $.model;
        const frames = framesOf(run);
        const reply = { id: run.id, role: "assistant", parts: frames[run.at]?.parts ?? [] };
        const rest = (messages as ReadonlyArray<ChatMessage>).filter((message) => message.id !== run.id);
        const next = { ...run, at: run.at + 1 };
        return next.at < frames.length
          ? $.evolve({ messages: [...rest, reply], run: next }).run(wait(next))
          : $.evolve({ messages: [...rest, reply], run: null });
      },
      AnsweredApproval: ($, { approved }) => {
        const messages = $.model.messages as ReadonlyArray<ChatMessage>;
        const last = messages.at(-1);
        if (last === undefined) return $.model;
        const run = { turn: chat.resume(last.id), at: 0, approved, id: last.id };
        const parts = last.parts.map((part) =>
          part.type === "tool" && part.state === "approval-requested" ? { ...part, approved, state: "approval-responded" } : part,
        );
        return $.evolve({ messages: [...messages.slice(0, -1), { ...last, parts }], run }).run(wait(run));
      },
      Replaced: ($, { messages }) => $.evolve({ messages, run: null }).run(Command.interrupt(WaitForReply)),
      ToggledRow: ($, { id, open }) => $.evolve({ open: { ...$.model.open, [id]: open } }),
      Patched: ($, { patch }) => $.evolve({ extra: { ...$.model.extra, ...patch } }),
    },
    view: (h, model) => {
      const messages = model.messages as ReadonlyArray<ChatMessage>;
      return options.view(h as unknown as Html.H<ChatDemoMessage>, {
        messages,
        busy: model.run !== null,
        streaming: (message) => model.run?.id === message.id,
        settled: model.settled,
        next: chat.next(messages),
        rows: {
          isOpen: (id, initial) => model.open[id] ?? initial,
          toggle: (id, open) => ChatDemoMessage.ToggledRow({ id, open }),
        },
        extra: model.extra,
        send: (message, after = messages) => ChatDemoMessage.Sent({ messages: after, message }),
        type: (text) =>
          ChatDemoMessage.Sent({ messages, message: { id: `typed-${messages.length}`, role: "user", parts: [{ type: "text", text }] } }),
        approve: (approved) => ChatDemoMessage.AnsweredApproval({ approved }),
        replace: (messages) => ChatDemoMessage.Replaced({ messages }),
        patch: (patch) => ChatDemoMessage.Patched({ patch }),
      });
    },
  });
};
