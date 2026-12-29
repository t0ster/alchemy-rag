import { textsIn } from "@lad2/texts/texts";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlFiles } from "effect/ui/html";
import { Archive, ChevronDown, ChevronRight } from "lucide";
import { Icon } from "#components/ui/lib/ui";
import { ChatControls, DeleteChatDialog } from "#components/ChatControls";
import type { FrameOptions } from "#components/Frame";
import { AiChat } from "#components/AiChat";
import { type ModelProvider, ModelSelector } from "#components/ui/ai-elements/model-selector";
import { Chat, type ChatMessage, type ChatPart, dataParts, messageText } from "#components/ui/lib/chat";
import { MessageScrollerState } from "#components/ui/message-scroller";
import { SidebarMenuButton, SidebarState, sidebarStart } from "#components/ui/sidebar";
import type { Demo, Entry } from "../demo.ts";

// The gallery is in English.
const t = textsIn("en");

// The agent is a script that plays in your browser. Each `Chat` below is a
// task it knows, as a conversation. A real page sends your message to a
// server and shows the reply as it comes.

const buildPasses = `▲ Next.js 16.0.0

✓ Compiled successfully in 3.8s
✓ Linting and checking validity of types
✓ Generating static pages (9/9)`;

const failingBuild = new Chat()
  .user("Fix the failing build")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.data("compaction", "context", { status: "in_progress" }).sleep(2000);
    writer.data("compaction", "context", { status: "done" });
    writer.reasoning("I should run the build first and read the error.");
    writer.sleep(300);
    writer.tool("runCommand", { input: { command: "pnpm build" } }).sleep(1400).output({
      stdout: `▲ Next.js 16.0.0

Failed to compile.

./app/blog/[slug]/page.tsx:14:44
Type error: Property 'publishedAt' does not exist on type 'Post'.`,
    });
    writer.reasoning("The Post type calls the field date now, and the blog page still reads publishedAt. I should check that nothing else does.");
    writer.sleep(300);
    writer
      .tool("runCommand", { input: { command: "rg -n publishedAt app lib" } })
      .sleep(700)
      .output({ stdout: "app/blog/[slug]/page.tsx:14:  const published = formatDate(post.publishedAt)" });
    writer.tool("runCommand", { input: { command: "sed -i 's/post.publishedAt/post.date/' 'app/blog/[slug]/page.tsx'" } }).sleep(400).output({ stdout: "" });
    writer.tool("runCommand", { input: { command: "pnpm build" } }).sleep(1400).output({ stdout: buildPasses });
    writer.sleep(400).text(`The build failed on a renamed field. \`Post\` calls it \`date\` now, but the blog page still read \`publishedAt\`.

- Changed \`post.publishedAt\` to \`post.date\` in \`app/blog/[slug]/page.tsx\`.
- Ran \`pnpm build\` again, and it passes.`);
  })
  .user("Add a test so it doesn't break again")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "pnpm vitest run app/blog" } }).sleep(1200).output({
      stdout: "✓ app/blog/[slug]/page.test.tsx (2 tests) 41ms\n\n Test Files  1 passed (1)\n      Tests  2 passed (2)",
    });
    writer.sleep(400).text("Added `app/blog/[slug]/page.test.tsx`. It renders a post and checks that its date shows, so a renamed field fails the test before it breaks the build. Both tests pass.");
  });

const unusedDependencies = new Chat()
  .user("Find unused dependencies")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "npx knip --dependencies" } }).sleep(1600).output({
      stdout: "Unused dependencies (3)\nclassnames  package.json:12:6\nlodash      package.json:18:6\nmoment      package.json:21:6",
    });
    writer.sleep(400).text(`Three packages are not imported anywhere:

- \`classnames\`
- \`lodash\`
- \`moment\`

Should I remove them?`);
  })
  .user("Yes, remove them")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "pnpm remove classnames lodash moment" } }).sleep(1400).output({
      stdout: "Packages: -3\n\ndependencies:\n- classnames 2.5.1\n- lodash 4.17.21\n- moment 2.30.1\n\nDone in 1.9s",
    });
    writer.tool("runCommand", { input: { command: "pnpm build" } }).sleep(1400).output({ stdout: buildPasses });
    writer.sleep(400).text("Removed all three, and the build still passes.");
  });

const darkMode = new Chat()
  .user("Add a dark mode toggle to the settings page")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning("I need to know how themes are set up before I add a toggle. If next-themes is already in the layout, the toggle only has to call setTheme.");
    writer.sleep(400);
    writer.tool("runCommand", { input: { command: "rg -l ThemeProvider app" } }).sleep(800).output({ stdout: "app/layout.tsx" });
    writer.sleep(500).text(`next-themes is already set up in \`app/layout.tsx\`, so the toggle only has to call \`setTheme\`.

**Changes**

- Added \`components/mode-toggle.tsx\` with a Light and a Dark option.
- Put \`<ModeToggle />\` next to the Appearance heading in \`app/settings/page.tsx\`.

\`\`\`tsx
const { setTheme } = useTheme()
\`\`\``);
  })
  .user("Make it follow the system setting by default")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning("The default theme lives on the ThemeProvider. I should check what it is set to now.");
    writer.sleep(400);
    writer
      .tool("runCommand", { input: { command: "rg -n defaultTheme app/layout.tsx" } })
      .sleep(800)
      .output({ stdout: '12:  <ThemeProvider attribute="class" defaultTheme="light">' });
    writer.sleep(500).text(`It was set to \`light\`. I changed the \`ThemeProvider\` in \`app/layout.tsx\`:

\`\`\`tsx
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
\`\`\`

New visitors now get the theme of their system. The toggle also has a **System** option, so anyone who picked Light or Dark can switch back.`);
  })
  .user("Run the build before I ship it")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "pnpm build" } }).sleep(1600).output({
      stdout: "▲ Next.js 16.0.0\n\n✓ Compiled successfully in 4.2s\n✓ Linting and checking validity of types\n✓ Generating static pages (12/12)",
    });
    writer.sleep(500).text(`The build passes, so it is ready to ship.

- Compiled in **4.2s**.
- No lint or type errors.
- Generated all **12** static pages.`);
  });

const signupTests = new Chat()
  .user("Write tests for the signup form")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning("I need to see what the form checks before I test it.");
    writer.sleep(300);
    writer.tool("runCommand", { input: { command: "rg -n setError components/signup-form.tsx" } }).sleep(800).output({
      stdout: '24:      setError("email", "Enter a valid email address.")\n28:      setError("password", "Use at least 8 characters.")',
    });
    writer.tool("runCommand", { input: { command: "pnpm vitest run components/signup-form.test.tsx" } }).sleep(1400).output({
      stdout: "✓ components/signup-form.test.tsx (4 tests) 62ms\n\n Test Files  1 passed (1)\n      Tests  4 passed (4)",
    });
    writer.sleep(400).text(`Added four tests in \`components/signup-form.test.tsx\`:

- An empty form shows both errors.
- A bad email shows the email error.
- A short password shows the password error.
- A valid form calls \`onSubmit\`.

All four pass.`);
  });

const overview = "https://www.nasa.gov/wp-content/uploads/2015/02/hst_overview_fact_sheet.pdf";
const optics = {
  title: "Hubble Space Telescope – An Overview · p. 1",
  url: `${overview}#page=1`,
  reference: 1,
  description: "Hubble observes above the atmosphere. Its primary mirror measures 2.4 meters across.",
};
const pointing = {
  title: "Hubble Space Telescope – An Overview · p. 2",
  url: `${overview}#page=2`,
  reference: 2,
  description: "Hubble uses reaction wheels to turn and gyroscopes to measure its motion.",
};

const documentSearch = new Chat()
  .user("How does Hubble take such sharp photos?")
  .sleep(400)
  .assistant(({ writer }) => {
    writer.tool("searchDocuments", { input: { query: "Hubble optics and pointing accuracy" } })
      .sleep(1600).output({ results: [optics, pointing] });
    writer.sleep(300).text("Hubble orbits above the turbulent air that makes stars twinkle. Its 2.4-meter mirror collects faint light without that atmospheric blur. ");
    writer.text(`[1](${optics.url})`);
    writer.sourceUrl(optics);
    writer.text("\n\nIt also has to hold its aim. Reaction wheels turn the telescope, gyroscopes track its motion, and guidance sensors lock onto stars to keep the image steady. ");
    writer.text(`[2](${pointing.url})`);
    writer.sourceUrl(pointing);
  });

/** The tasks the agent knows. A new chat offers the first message of each. */
const scripts = [failingBuild, unusedDependencies, darkMode, signupTests, documentSearch];

/** The reply to a message that is in no script. */
const unknown = new Chat()
  .user("")
  .sleep(500)
  .assistant(({ writer }) => writer.text("This demo only plays the suggested tasks. Pick a suggestion, or start a new chat to see them all."));

const providers: ReadonlyArray<ModelProvider> = [
  { name: "OpenAI", models: [{ id: "gpt-5", name: "GPT-5" }, { id: "gpt-5-mini", name: "GPT-5 mini" }] },
  { name: "Anthropic", models: [{ id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5" }, { id: "claude-haiku-4-5", name: "Claude Haiku 4.5" }] },
];
const efforts = [{ id: "low", name: "Low" }, { id: "medium", name: "Medium" }, { id: "high", name: "High" }];

/** A reply as it plays: frame `at` of `script`'s turn `turn` comes next. `token` tells this reply from one that was dropped. */
const Run = Schema.Struct({ script: Schema.Number, turn: Schema.Number, at: Schema.Number, id: Schema.String, token: Schema.Number });
type Run = typeof Run.Type;

const AiChatMessage = UiSchema.TaggedEnum({
  UpdatedDraft: { draft: Schema.String },
  Sent: { text: Schema.String },
  AdvancedReply: { chat: Schema.String, token: Schema.Number },
  ClickedStop: {},
  ClickedNewChat: {},
  ClickedChat: { id: Schema.String },
  ChangedChatMenu: { id: Schema.NullOr(Schema.String) },
  PickedChatAction: { id: Schema.String, action: Schema.String, header: Schema.Boolean },
  UpdatedTitle: { title: Schema.String },
  SavedTitle: {},
  CanceledRename: {},
  ToggledArchive: {},
  CanceledDelete: {},
  ConfirmedDelete: {},
  ChangedSidebar: { sidebar: SidebarState },
  ClickedAttach: {},
  PickedFiles: { names: Schema.Array(Schema.String) },
  RemovedFile: { id: Schema.String },
  ChangedMenu: { menu: Schema.NullOr(Schema.Literals(["model", "effort"])) },
  PickedModel: { model: Schema.optional(Schema.String), effort: Schema.optional(Schema.String) },
  Scrolled: { scroll: MessageScrollerState },
  ChangedContext: { open: Schema.Boolean },
  ToggledRow: { id: Schema.String, open: Schema.Boolean },
  ChangedTip: { tip: Schema.NullOr(Schema.String) },
  ClickedCopy: { id: Schema.String, text: Schema.String },
  SettledCopy: { id: Schema.String, copied: Schema.Boolean },
  ElapsedCopied: { id: Schema.String },
  ClickedRetry: {},
  ClickedEdit: { id: Schema.String },
  UpdatedEdit: { text: Schema.String },
  CanceledEdit: {},
  SentEdit: {},
});

/** One chat. Its reply plays on while another chat is open. */
const ChatSession = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  archived: Schema.Boolean,
  /** The task the chat follows, -1 for none. */
  script: Schema.Number,
  messages: Schema.Any,
  /** The reply being written. */
  run: Schema.NullOr(Run),
});
type ChatSession = typeof ChatSession.Type;

const Model = Schema.Struct({
  /** Your chats, newest first. */
  chats: Schema.Array(ChatSession),
  /** The open chat, null for a new one. */
  current: Schema.NullOr(Schema.String),
  /** How many chats have been started. It names the next. */
  started: Schema.Number,
  /** How many replies have started. It names the next. */
  runs: Schema.Number,
  sidebar: SidebarState,
  chatMenu: Schema.NullOr(Schema.String),
  renaming: Schema.NullOr(Schema.Struct({ header: Schema.Boolean, id: Schema.String, title: Schema.String })),
  deleting: Schema.NullOr(Schema.String),
  archiveOpen: Schema.Boolean,
  draft: Schema.String,
  files: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
  /** How many files have been attached. It names the next. */
  picked: Schema.Number,
  model: Schema.String,
  effort: Schema.String,
  menu: Schema.NullOr(Schema.Literals(["model", "effort"])),
  scroll: MessageScrollerState,
  // What is kept of a message is under its chat's id and its own, as `chat:message`.
  /** The agent's steps you opened or closed. */
  contextOpen: Schema.Boolean,
  open: Schema.Record(Schema.String, Schema.Boolean),
  // These are of the open chat.
  tip: Schema.NullOr(Schema.String),
  copied: Schema.NullOr(Schema.String),
  editing: Schema.NullOr(Schema.Struct({ id: Schema.String, text: Schema.String })),
});
type Model = typeof Model.Type;

const messagesOf = (chat: ChatSession | undefined): ReadonlyArray<ChatMessage> => chat?.messages ?? [];
const openChat = (model: Model) => model.chats.find((chat) => chat.id === model.current);
// Like the replies, generated titles are scripted in the gallery.
const titles = ["Build failure", "Unused dependencies", "Dark mode settings", "Signup form tests", "Hubble’s sharp images"];
const summary = (chat: ChatSession) => ({ id: chat.id, title: chat.title, answering: chat.run !== null });

const put = (chats: ReadonlyArray<ChatSession>, chat: ChatSession) =>
  chats.map((old) => (old.id === chat.id ? chat : old));
const noScroll = { start: false, end: false };

const framesOf = (run: Run) => (run.script === -1 ? unknown : scripts[run.script]!).frames(run.turn, true);

const PlayReply = Command.make(
  "PlayAgentReply",
  { args: { ms: Schema.Number, chat: Schema.String, token: Schema.Number } },
  ({ chat, ms, token }) => Effect.as(Effect.sleep(ms), AiChatMessage.AdvancedReply({ chat, token })),
);
const wait = (chat: string, run: Run) => PlayReply.make({ ms: framesOf(run)[run.at]?.after ?? 0, chat, token: run.token });

const CopyText = Command.make("CopyChatText", { args: { id: Schema.String, text: Schema.String } }, ({ id, text }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
    Effect.match({
      onSuccess: () => AiChatMessage.SettledCopy({ id, copied: true }),
      onFailure: () => AiChatMessage.SettledCopy({ id, copied: false }),
    }),
  ),
);
/** "Copied" shows for a moment. */
const ShowCopied = Command.make("ShowChatCopied", { args: { id: Schema.String } }, ({ id }) =>
  Effect.as(Effect.sleep("2 seconds"), AiChatMessage.ElapsedCopied({ id })),
);

/** Ignores case and a full stop at the end, as people type. */
const plain = (text: string) => text.trim().toLowerCase().replace(/[.!]$/, "");

/** The scripted message `text` is: in a new chat the first of any task, later the next one of the chat's task. */
const scripted = (text: string, script: number, messages: ReadonlyArray<ChatMessage>) => {
  const offered = messages.length === 0
    ? scripts.map((chat, index) => ({ script: index, message: chat.get(1)[0] }))
    : [{ script, message: scripts[script]?.next(messages) }];
  return offered.find((option): option is { script: number; message: ChatMessage } =>
    option.message !== undefined && plain(messageText(option.message)) === plain(text),
  );
};

/** Your message of `text` and `files` after `before`, and the task the chat follows with it. */
const compose = (text: string, files: ReadonlyArray<ChatPart>, before: ReadonlyArray<ChatMessage>, script: number) => {
  const match = scripted(text, script, before);
  const message: ChatMessage = { id: match?.message.id ?? `typed-${before.length}`, role: "user", parts: [{ type: "text", text: text.trim() }, ...files] };
  return { message, script: match?.script ?? (before.length === 0 ? -1 : script) };
};

/** Plays the reply to `message`. */
const replyTo = (message: ChatMessage, script: number, token: number): Run => {
  const turn = scripts[0]!.turnOf(message.id);
  return turn === -1 || script === -1
    ? { script: -1, turn: 1, at: 0, id: `${message.id}-reply`, token }
    : { script, turn: turn + 1, at: 0, id: scripts[script]!.answerId(turn + 1), token };
};

/** `chat` with `message` after `before`, and the reply to it that starts. */
const asking = (model: Model, chat: ChatSession, before: ReadonlyArray<ChatMessage>, message: ChatMessage, script: number) => {
  const run = replyTo(message, script, model.runs);
  const title = chat.title || titles[script] || messageText(message).slice(0, 60);
  const asked = { ...chat, title, archived: false, script, messages: [...before, message], run };
  const chats = [asked, ...model.chats.filter((old) => old.id !== chat.id)];
  return { run: wait(asked.id, run), fields: { chats, current: asked.id, runs: model.runs + 1, editing: null } };
};

const isFile = (part: ChatPart) => part.type === "data" && part.name === "file";

/**
 * The chat up to `script`'s turn `turn`, with that turn's reply as it stood when
 * `upTo` first held, and `end` after it: how it was stopped or failed.
 */
const cut = (script: Chat, turn: number, upTo: (parts: ReadonlyArray<ChatPart>) => boolean, end: ChatPart): ReadonlyArray<ChatMessage> => {
  const frames = script.frames(turn, true);
  const parts = (frames.find((frame) => upTo(frame.parts)) ?? frames.at(-1))?.parts ?? [];
  return [...script.get(turn), { id: script.answerId(turn), role: "assistant", parts: [...parts, end] }];
};

/** A command is running: `count` have been started. */
const runningCommand = (count: number) => (parts: ReadonlyArray<ChatPart>) =>
  parts.filter((part) => part.type === "tool").length === count && parts.some((part) => part.type === "tool" && part.state === "input-available");

const stopped: ChatPart = { type: "data", name: "stopped", id: "stopped", data: {} };
const failed: ChatPart = { type: "data", name: "error", id: "error", data: { message: "The agent lost its connection before it finished. What it did so far is above." } };

/** The chat as it was when you finished the task. */
const finished = (script: number): ChatSession => ({ id: `chat-${script + 1}`, script, title: titles[script]!, archived: false, messages: scripts[script]!.get(), run: null });

/** The open chat: its task and messages. The other tasks' chats are under it, finished. */
interface Start {
  readonly script: number;
  readonly messages: ReadonlyArray<ChatMessage>;
  /** The reply to the last message plays on open. */
  readonly answering?: boolean;
}

type Msg = typeof AiChatMessage.Type;

const chatControls = (h: Html.H<Msg>, model: Model): Pick<FrameOptions<Msg>, "headerTitle" | "chatAction" | "chatEditor" | "archive"> => {
  const archived = model.chats.filter((chat) => chat.archived);
  const current = openChat(model);
  return {
    ...(archived.length > 0 && {
      archive: {
        toggle: SidebarMenuButton(h).attr("aria-expanded", model.archiveOpen ? "true" : "false").on("click", AiChatMessage.ToggledArchive()).children(
          Icon(h, Archive), h.span("Archived chats"), Icon(h, model.archiveOpen ? ChevronDown : ChevronRight, { class: "ml-auto" }),
        ),
        chats: model.archiveOpen ? archived.map(summary) : [],
      },
    }),
    ...ChatControls<Msg>(h, {
      t, current: current && summary(current), menu: model.chatMenu, edit: model.renaming,
      onMenu: (id) => AiChatMessage.ChangedChatMenu({ id }),
      onRename: ({ id }, header) => AiChatMessage.PickedChatAction({ id, header, action: "rename" }),
      onUpdate: (title) => AiChatMessage.UpdatedTitle({ title }),
      save: AiChatMessage.SavedTitle(),
      cancel: AiChatMessage.CanceledRename(),
      archived,
      onArchive: (id) => AiChatMessage.PickedChatAction({ id, header: false, action: "archive" }),
      onDelete: (id) => AiChatMessage.PickedChatAction({ id, header: false, action: "delete" }),
    }),
  };
};

const aiChatDemo = (name: string, start?: Start) => {
  const last = start?.messages.at(-1);
  const run = start?.answering && last !== undefined ? replyTo(last, start.script, 0) : null;
  const open: ReadonlyArray<ChatSession> = start === undefined ? [] : [{ id: "chat-0", script: start.script, title: titles[start.script]!, archived: false, messages: start.messages, run }];
  const others = start === undefined ? [] : scripts.flatMap((_, script) => (script === start.script ? [] : [finished(script)]));
  return Html.component({ name: `AiChat${name}Demo`, model: Model, message: AiChatMessage }).make({
    init: ($) => {
      const step = $.set({
        chats: [...open, ...others], current: open[0]?.id ?? null, started: scripts.length + 1, runs: run === null ? 0 : 1,
        chatMenu: null, renaming: null, deleting: null, archiveOpen: false,
        sidebar: sidebarStart, draft: "", files: [], picked: 0, model: "gpt-5", effort: "medium", menu: null, scroll: noScroll,
        contextOpen: false, open: {}, tip: null, copied: null, editing: null,
      });
      return run === null ? step : step.run(wait("chat-0", run));
    },
    update: {
      UpdatedDraft: ($, { draft }) => $.evolve({ draft }),
      // From a new chat it starts one, on top of the others.
      Sent: ($, { text }) => {
        const chat = openChat($.model) ?? { id: `chat-${$.model.started}`, script: -1, title: "", archived: false, messages: [], run: null };
        if (text.trim() === "" || chat.run !== null) return $.model;
        const files = $.model.files.map((file): ChatPart => ({ type: "data", name: "file", id: file.id, data: { name: file.name } }));
        const { message, script } = compose(text, files, messagesOf(chat), chat.script);
        const { fields, run } = asking($.model, chat, messagesOf(chat), message, script);
        return $.evolve({ ...fields, started: $.model.current === null ? $.model.started + 1 : $.model.started, draft: "", files: [] }).run(run);
      },
      AdvancedReply: ($, { chat: id, token }) => {
        const chat = $.model.chats.find((chat) => chat.id === id);
        const run = chat?.run;
        if (chat === undefined || run === null || run === undefined || run.token !== token) return $.model;
        const frames = framesOf(run);
        const reply: ChatMessage = { id: run.id, role: "assistant", parts: frames[run.at]?.parts ?? [] };
        const messages = [...messagesOf(chat).filter((message) => message.id !== run.id), reply];
        const next = { ...run, at: run.at + 1 };
        return next.at < frames.length
          ? $.evolve({ chats: put($.model.chats, { ...chat, messages, run: next }) }).run(wait(id, next))
          : $.evolve({ chats: put($.model.chats, { ...chat, messages, run: null }) });
      },
      // The reply keeps what it has, and the wait for its next part comes to nothing.
      ClickedStop: ($) => {
        const chat = openChat($.model);
        const run = chat?.run;
        if (chat === undefined || run === null || run === undefined) return $.model;
        const messages = messagesOf(chat);
        const reply = messages.find((message) => message.id === run.id) ?? { id: run.id, role: "assistant", parts: [] };
        const stopped: ChatMessage = { ...reply, parts: [...reply.parts, { type: "data", name: "stopped", id: "stopped", data: {} }] };
        return $.evolve({ chats: put($.model.chats, { ...chat, messages: [...messages.filter((message) => message.id !== run.id), stopped], run: null }) });
      },
      ClickedNewChat: ($) => $.evolve({ current: null, sidebar: { ...$.model.sidebar, openMobile: false }, scroll: noScroll, tip: null, copied: null, editing: null }),
      ClickedChat: ($, { id }) => $.evolve({ current: id, sidebar: { ...$.model.sidebar, openMobile: false }, scroll: noScroll, tip: null, copied: null, editing: null }),
      ChangedChatMenu: ($, { id }) => $.evolve({ chatMenu: id }),
      PickedChatAction: ($, { id, action, header }) => {
        const chat = $.model.chats.find((chat) => chat.id === id);
        if (!chat) return $.model;
        if (action === "rename") return $.evolve({ chatMenu: null, renaming: { id, header, title: chat.title } });
        if (action === "delete") return $.evolve({ chatMenu: null, deleting: id });

        return $.evolve({
          chatMenu: null,
          chats: put($.model.chats, { ...chat, archived: !chat.archived }),
          ...(!chat.archived && $.model.current === id && { current: null, editing: null, scroll: noScroll }),
        });
      },
      UpdatedTitle: ($, { title }) => $.model.renaming ? $.evolve({ renaming: { ...$.model.renaming, title } }) : $.model,
      SavedTitle: ($) => {
        const edit = $.model.renaming;
        const title = edit?.title.trim();
        const chat = $.model.chats.find((chat) => chat.id === edit?.id);
        return $.evolve({ renaming: null, chats: chat && title ? put($.model.chats, { ...chat, title }) : $.model.chats });
      },
      CanceledRename: ($) => $.evolve({ renaming: null }),
      ToggledArchive: ($) => $.evolve({ archiveOpen: !$.model.archiveOpen }),
      CanceledDelete: ($) => $.evolve({ deleting: null }),
      ConfirmedDelete: ($) => $.evolve({
        deleting: null,
        chats: $.model.chats.filter((chat) => chat.id !== $.model.deleting),
        ...($.model.current === $.model.deleting && { current: null, editing: null, scroll: noScroll }),
      }),
      ChangedSidebar: ($, { sidebar }) => $.evolve({ sidebar }),
      ClickedAttach: ($) =>
        $.run(HtmlFiles.pick(({ files }) => AiChatMessage.PickedFiles({ names: files.map((file) => file.name) }), { multiple: true })),
      PickedFiles: ($, { names }) =>
        $.evolve({
          files: [...$.model.files, ...names.map((name, index) => ({ id: `file-${$.model.picked + index}`, name }))],
          picked: $.model.picked + names.length,
        }),
      RemovedFile: ($, { id }) => $.evolve({ files: $.model.files.filter((file) => file.id !== id) }),
      ChangedMenu: ($, { menu }) => $.evolve({ menu }),
      PickedModel: ($, { effort, model }) => $.evolve({ model: model ?? $.model.model, effort: effort ?? $.model.effort, menu: null }),
      Scrolled: ($, { scroll }) => $.evolve({ scroll }),
      ChangedContext: ($, { open }) => $.evolve({ contextOpen: open }),
      ToggledRow: ($, { id, open }) => $.evolve({ open: { ...$.model.open, [id]: open } }),
      ChangedTip: ($, { tip }) => $.evolve({ tip }),
      ClickedCopy: ($, { id, text }) => $.run(CopyText.make({ id, text })),
      SettledCopy: ($, { copied, id }) => (copied ? $.evolve({ copied: id }).run(ShowCopied.make({ id })) : $.model),
      // A later copy shows on.
      ElapsedCopied: ($, { id }) => ($.model.copied === id ? $.evolve({ copied: null }) : $.model),
      ClickedRetry: ($) => {
        const chat = openChat($.model);
        const messages = messagesOf(chat);
        const at = messages.findLastIndex((message) => message.role === "user");
        const message = messages[at];
        if (chat === undefined || message === undefined) return $.model;
        const { fields, run } = asking($.model, chat, messages.slice(0, at), message, chat.script);
        return $.evolve(fields).run(run);
      },
      ClickedEdit: ($, { id }) => {
        const message = messagesOf(openChat($.model)).find((message) => message.id === id);
        return message === undefined ? $.model : $.evolve({ editing: { id, text: messageText(message) } });
      },
      UpdatedEdit: ($, { text }) => ($.model.editing === null ? $.model : $.evolve({ editing: { ...$.model.editing, text } })),
      CanceledEdit: ($) => $.evolve({ editing: null }),
      // Your changed message takes the old one's place, and the messages after it go.
      SentEdit: ($) => {
        const { editing } = $.model;
        const chat = openChat($.model);
        const messages = messagesOf(chat);
        const at = messages.findIndex((message) => message.id === editing?.id);
        const old = messages[at];
        if (chat === undefined || editing === null || old === undefined || editing.text.trim() === "") return $.model;
        const before = messages.slice(0, at);
        const { message, script } = compose(editing.text, old.parts.filter(isFile), before, chat.script);
        const { fields, run } = asking($.model, chat, before, message, script);
        return $.evolve(fields).run(run);
      },
    },
    view: (h, model) => {
      const chat = openChat(model);
      const messages = messagesOf(chat);
      const last = messages.at(-1);
      // The task goes on once a reply has come to its end, not when it stopped or failed.
      const done = last?.role === "assistant" && dataParts(last, "stopped").length === 0 && dataParts(last, "error").length === 0;
      const next = done ? scripts[chat?.script ?? -1]?.next(messages) : undefined;
      const key = (id: string) => `${model.current}:${id}`;
      const screen = AiChat(h, {
        t,
        waitingLabel: t("aiChat.working"),
        sidebar: { state: model.sidebar, onChange: (sidebar) => AiChatMessage.ChangedSidebar({ sidebar }) },
        chats: model.chats.filter((chat) => !chat.archived).map(summary),
        ...chatControls(h, model),
        current: model.current,
        onOpenChat: (id) => AiChatMessage.ClickedChat({ id }),
        title: chat?.title ?? "New chat",
        messages,
        anchorIndex: messages.findLastIndex((message) => message.role === "user"),
        answering: chat?.run != null,
        streaming: (message) => chat?.run?.id === message.id,
        context: chat && {
          usage: { used: 10660, size: 128000 },
          open: model.contextOpen,
          onOpenChange: (open) => AiChatMessage.ChangedContext({ open }),
        },
        rows: {
          isOpen: (id, initial) => model.open[key(id)] ?? initial,
          toggle: (id, open) => AiChatMessage.ToggledRow({ id: key(id), open }),
        },
        actions: {
          tip: model.tip,
          onTip: (tip) => AiChatMessage.ChangedTip({ tip }),
          copied: model.copied,
          onCopy: (message) => AiChatMessage.ClickedCopy({ id: message.id, text: messageText(message) }),
          onRetry: AiChatMessage.ClickedRetry(),
          edit: {
            editing: model.editing,
            onEdit: (message) => AiChatMessage.ClickedEdit({ id: message.id }),
            onEditText: (text) => AiChatMessage.UpdatedEdit({ text }),
            onCancelEdit: AiChatMessage.CanceledEdit(),
            onSendEdit: AiChatMessage.SentEdit(),
          },
        },
        scroller: { state: model.scroll, onChange: (scroll) => AiChatMessage.Scrolled({ scroll }), autoScroll: true },
        suggestions: chat === undefined ? scripts.map((script) => messageText(script.get(1)[0]!)) : next === undefined ? [] : [messageText(next)],
        onSuggestion: (text) => AiChatMessage.Sent({ text }),
        onNewChat: AiChatMessage.ClickedNewChat(),
        draft: model.draft,
        onDraft: (draft) => AiChatMessage.UpdatedDraft({ draft }),
        onSend: AiChatMessage.Sent({ text: model.draft }),
        onStop: AiChatMessage.ClickedStop(),
        files: model.files,
        onAttach: AiChatMessage.ClickedAttach(),
        onRemove: (id) => AiChatMessage.RemovedFile({ id }),
        models: ModelSelector(h, {
          t,
          providers, efforts, model: model.model, effort: model.effort, open: model.menu,
          onOpenChange: (menu) => AiChatMessage.ChangedMenu({ menu }),
          onChange: (picked) => AiChatMessage.PickedModel(picked),
        }),
      });
      return h.div.class("contents").children(screen, DeleteChatDialog(h, {
        t,
        title: model.chats.find((chat) => chat.id === model.deleting)?.title,
        cancel: AiChatMessage.CanceledDelete(),
        confirm: AiChatMessage.ConfirmedDelete(),
      }));
    },
  }) as unknown as Demo;
};

export const aiChat: Entry = {
  title: "AI chat",
  description: "Search a document or ask for a code change. The agent is a script that plays in your browser.",
  examples: [
    // Your first visit: no chats yet.
    { name: "New chat", demo: aiChatDemo("NewChat") },
    { name: "Document search", demo: aiChatDemo("DocumentSearch", { script: 4, messages: documentSearch.get(1), answering: true }) },
    { name: "Answering", demo: aiChatDemo("Answering", { script: 0, messages: failingBuild.get(1), answering: true }) },
    { name: "Answered", demo: aiChatDemo("Answered", { script: 1, messages: unusedDependencies.get(2) }) },
    // You stopped it during the second build.
    { name: "Stopped", demo: aiChatDemo("Stopped", { script: 0, messages: cut(failingBuild, 1, runningCommand(4), stopped) }) },
    // It failed while the tests ran.
    { name: "Failed", demo: aiChatDemo("Failed", { script: 3, messages: cut(signupTests, 1, runningCommand(2), failed) }) },
    { name: "Long chat", demo: aiChatDemo("LongChat", { script: 2, messages: darkMode.get() }) },
  ],
};
