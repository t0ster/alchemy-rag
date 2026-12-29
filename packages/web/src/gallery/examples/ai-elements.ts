import { textsIn } from "@lad2/texts/texts";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlFiles } from "effect/ui/html";
import {
  Check, ChevronRight, CircleX, Copy, FileText, Globe, Paperclip, Pencil, Plus, RefreshCcw, RotateCw, Telescope, ThumbsDown, ThumbsUp, ArrowUp, Terminal as TerminalIcon,
} from "lucide";
import { ChainOfThought } from "#components/ui/ai-elements/chain-of-thought";
import { Chat as ChatThread } from "#components/ui/ai-elements/chat";
import { Checkpoint } from "#components/ui/ai-elements/checkpoint";
import { Confirmation } from "#components/ui/ai-elements/confirmation";
import { Context } from "#components/ui/ai-elements/context";
import { SearchDocumentsTool } from "#components/ui/ai-elements/search-documents.tool";
import { type FileNode, FileTree } from "#components/ui/ai-elements/file-tree";
import { type CitationSource, InlineCitation } from "#components/ui/ai-elements/inline-citation";
import { AssistantMessage, MessageAction, UserMessage } from "#components/ui/ai-elements/message";
import { type ModelProvider, ModelSelector, type ModelSelectorOpen } from "#components/ui/ai-elements/model-selector";
import { Plan, type PlanData } from "#components/ui/ai-elements/plan";
import { promptGroupClass, PromptInput, promptTextarea } from "#components/ui/ai-elements/prompt-input";
import { Queue, type Todo } from "#components/ui/ai-elements/queue";
import { Reasoning } from "#components/ui/ai-elements/reasoning";
import { Sources, sourcesOf } from "#components/ui/ai-elements/sources";
import { StackTrace } from "#components/ui/ai-elements/stack-trace";
import { Subagent, type SubagentRun } from "#components/ui/ai-elements/subagent";
import { Suggestions } from "#components/ui/ai-elements/suggestion";
import { Task, type TaskData } from "#components/ui/ai-elements/task";
import { Terminal } from "#components/ui/ai-elements/terminal";
import { TestResults, type Suite } from "#components/ui/ai-elements/test-results";
import { RunCommandTool } from "#components/ui/ai-elements/run-command.tool";
import { Markdown } from "#components/ui/lib/markdown";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { CodeBlock, CodeBlockContent, CodeBlockLine } from "#components/ui/code-block";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, dropdownMenuProps, DropdownMenuSeparator, DropdownMenuTrigger,
} from "#components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupButton } from "#components/ui/input-group";
import { MessageFooter } from "#components/ui/message";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "#components/ui/sheet";
import { Tooltip, TooltipContent, tooltipProps, TooltipTrigger } from "#components/ui/tooltip";
import { Trace, TraceIcon, TraceLine, TraceTitle } from "#components/ui/trace";
import { Chat, type ChatApi, chatDemo, type ChatMessage, dataParts, messageText, type ToolPart, toolParts } from "#components/ui/lib/chat";
import { collapsibleRow, row, type Rows } from "#components/ui/lib/trace-rows";
import { type Child, Icon, menuEvents, popupEvents, type Slot } from "#components/ui/lib/ui";
import { type Demo, demo, type Entry } from "../demo.ts";

// The gallery is in English.
const t = textsIn("en");

/** The column every pattern's transcript is in, and the button that plays it. */
const transcript = <M, Extra>(
  h: Html.H<M>,
  api: ChatApi<M, Extra>,
  answer: (message: ChatMessage, streaming: boolean) => Slot<M>,
  play: "replay" | "step" = "replay",
) => {
  const { busy, messages, next } = api;
  const question = messages[0];
  return h.div.class("flex min-h-72 w-full max-w-sm flex-col gap-4 py-6 text-sm").children(
    messages.map((message) =>
      message.role === "user"
        ? h.div.key(message.id).class("contents").children(UserMessage(h, { text: messageText(message) }))
        : h.div.key(message.id).class("contents").children(AssistantMessage(h, { children: answer(message, api.streaming(message)) })),
    ),
    !busy &&
      Button(h, {
        variant: "outline",
        size: "sm",
        class: "mt-auto self-start",
        onPress:
          play === "replay"
            ? question && api.send(question, [])
            : next === undefined
              ? api.replace([])
              : api.send(next),
      }).children(play === "replay" ? "Replay" : next === undefined ? "Reset" : "Send message"),
  );
};

const reply = <M>(h: Html.H<M>, message: ChatMessage): Child<M> => {
  const text = messageText(message);
  return text !== "" && h.p.children(text);
};

/** A pattern that only needs to remember its open rows. */
const rowsDemo = (name: string, view: <M>(h: Html.H<M>, rows: Rows<M>) => Child<M>) =>
  demo(name, { open: {} as Record<string, boolean> }, (h, { open }, set) =>
    h.div.class("w-full max-w-sm").children(
      view(h, {
        isOpen: (id, initial) => open[id] ?? initial,
        toggle: (id, value) => set({ open: { ...open, [id]: value } }),
      }),
    ),
  );

const command = (command: string, rest: Partial<ToolPart> = {}): ToolPart => ({
  type: "tool", name: "runCommand", id: command, input: { command }, state: "input-available", ...rest,
});

// --- tool ---

const tools = new Chat()
  .user("Which package managers are installed?")
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "node --version" } }).sleep(900).output({ stdout: "v24.18.0" });
    writer.tool("runCommand", { input: { command: "npm --version" } }).sleep(900).output({ stdout: "11.6.2" });
    writer.tool("runCommand", { input: { command: "pnpm --version" } }).sleep(900).error("command not found: pnpm");
    writer.text("Node 24 and npm 11 are installed. pnpm is not.");
  });

const packageJson = `{
  "name": "acme-chat",
  "private": true,
  "dependencies": {
    "@ai-sdk/react": "^4.0.0",
    "ai": "^7.0.0",
    "next": "^16.3.0"
  }
}`;

const readFile = new Chat()
  .user("Which AI SDK version does this app use?")
  .assistant(({ writer }) => {
    writer.tool("readFile", { input: { path: "package.json" } }).sleep(900).output({ path: "package.json", content: packageJson });
    writer.text("It uses ai 7 with @ai-sdk/react 4.");
  });

const cleanUp = new Chat()
  .user("Clean up the build folder.")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning("The build output lives in dist. Deleting it cannot be undone, so I should ask before I run the command.");
    writer.sleep(400);
    writer.tool("runCommand", { input: { command: "rm -rf dist" }, needsApproval: true, output: { stdout: "" } });
  })
  .assistant(({ approved, writer }) => {
    writer.sleep(600).text(approved ? "Removed the dist folder." : "Okay, I left the dist folder in place.");
  });

const approval = (name: string) =>
  chatDemo(name, {
    chat: cleanUp,
    messages: [],
    view: (h, api) =>
      transcript(h, api, (message, streaming) =>
        message.parts.map((part, index): Child<any> => {
          if (part.type === "text") return h.p.children(part.text);
          if (part.type === "reasoning") {
            return Trace(h).children(
              Reasoning(h, { t, id: `${message.id}/${index}`, text: part.text, running: streaming && part.state === "streaming", rows: api.rows }),
            );
          }
          if (part.type !== "tool") return null;
          if (part.state === "approval-requested") {
            return Confirmation(h, {
              title: `Run ${part.input.command}?`,
              description: "The command runs in this project.",
              onAnswer: api.approve,
            });
          }
          const denied = part.approved === false;
          const done = part.state === "output-available";
          return Trace(h).children(
            row(h, {
              status: denied || done ? undefined : "running",
              icon: TerminalIcon,
              title: `${denied ? "Denied" : done ? "Ran" : "Running"} ${part.input.command}`,
            }),
          );
        }), "step"),
  }) as unknown as Demo;

// --- reasoning, chain-of-thought, task, plan, queue ---

const slowDeploy = new Chat()
  .user("Why is the checkout deploy so slow?")
  .assistant(({ writer }) => {
    writer.reasoning(
      "The deploy log has three phases. Install takes 38s and next build takes 52s, both normal for this repo.\n\nImage optimization takes 3m 50s. It reruns on every deploy because its cache key includes the commit hash, so the cache never hits.",
      { delayMs: 40 },
    );
    writer.sleep(400).text(
      "Image optimization is the bottleneck. Key its cache on the lockfile and the image directory instead of the commit hash, and the deploy should take under two minutes.",
    );
  });

const research = new Chat()
  .user("Why is the checkout deploy so slow?")
  .assistant(({ writer }) => {
    writer.tool("readBuildLog", { input: { deployment: "dpl_8Kx2" } }).sleep(900).output({ log: "install    41s\ncompile    38s\nimages   3m 52s" });
    writer.tool("searchWeb", { input: { query: "next.js image cache key" } }).sleep(900).output({
      results: [
        { title: "Image component | nextjs.org", url: "https://nextjs.org/docs/app/api-reference/components/image" },
        { title: "Build cache | vercel.com", url: "https://vercel.com/docs/deployments/troubleshoot-a-build" },
      ],
    });
    writer.tool("searchCode", { input: { query: "cacheKey" } }).sleep(900).output({ files: ["next.config.ts", "scripts/optimize-images.ts"] });
    writer.text("Image optimization takes almost four minutes because its cache key includes the commit hash. Key it on the image directory instead.");
  });

const taskScript = [
  {
    id: "find",
    title: ["Finding the project files", "Found the project files"],
    steps: [
      ["Searching for generateMetadata", "Searched for generateMetadata"],
      ["Reading app/layout.tsx", "Read app/layout.tsx"],
      ["Reading app/page.tsx", "Read app/page.tsx"],
    ],
  },
  {
    id: "update",
    title: ["Updating the page metadata", "Updated the page metadata"],
    steps: [["Editing app/layout.tsx", "Edited app/layout.tsx"], ["Editing app/page.tsx", "Edited app/page.tsx"]],
  },
];
const taskAt = ({ steps, title }: (typeof taskScript)[number], done: number): TaskData => ({
  title: title[done < steps.length ? 0 : 1]!,
  steps: steps.slice(0, done + 1).map(([running, finished], index) => ({
    title: (index < done ? finished : running)!,
    status: index < done ? "done" : "running",
  })),
});
const metadata = new Chat()
  .user("Add Open Graph metadata to the home page.")
  .assistant(({ writer }) => {
    for (const task of taskScript) {
      for (let done = 0; done <= task.steps.length; done++) writer.data("task", task.id, taskAt(task, done)).sleep(900);
    }
    writer.text("Added Open Graph defaults to app/layout.tsx and a title, description and image for the home page in app/page.tsx.");
  });

const planSteps = ["Install @base-ui/react", "Replace the Radix imports", "Rename asChild to render", "Run the type checker"];
const planAt = (current: number): PlanData => ({
  title: "Plan: migrate to Base UI",
  steps: planSteps.map((title, index) => ({ title, status: index < current ? "done" : index === current ? "running" : "pending" })),
});
const migration = new Chat()
  .user("Migrate the dialog components to Base UI.")
  .assistant(({ writer }) => {
    planSteps.forEach((_, index) => writer.data("plan", "plan", planAt(index)).sleep(1200));
    writer.data("plan", "plan", planAt(planSteps.length));
    writer.text("Migrated Dialog and AlertDialog. The type checker passes.");
  });

const darkMode = ["Add a dark variant to the theme tokens", "Read the theme from a cookie", "Add a toggle to the settings page", "Check contrast on the charts"];
const todosAt = (current: number): ReadonlyArray<Todo> =>
  darkMode.map((content, index) => ({ content, status: index < current ? "completed" : index === current ? "in_progress" : "pending" }));
const todoList = new Chat()
  .user("Add dark mode to the settings page.")
  .assistant(({ writer }) => {
    darkMode.forEach((_, index) => {
      writer.tool("writeTodos", { input: { todos: todosAt(index) } }).output("Updated the todo list.");
      writer.sleep(1400);
    });
    writer.tool("writeTodos", { input: { todos: todosAt(darkMode.length) } }).output("Updated the todo list.");
    writer.text("Dark mode is in. The toggle is under Settings, Appearance.");
  });

// --- subagent, terminal, test-results, stack-trace, sources ---

const agentSteps = [
  { command: "grep -rn cacheKey scripts", stdout: "scripts/optimize-images.ts:14:  const cacheKey = process.env.COMMIT_SHA" },
  {
    command: "sed -n 13,15p scripts/optimize-images.ts",
    stdout: 'const cacheDir = ".next/cache/images"\nconst cacheKey = process.env.COMMIT_SHA\nconst cached = await restoreCache(cacheDir, cacheKey)',
  },
  { command: "ls public/images | wc -l", stdout: "1240" },
];
const agentRun = (done: number, report?: string): SubagentRun => ({
  steps: [...agentSteps.slice(0, done), ...agentSteps.slice(done, done + 1).map(({ command }) => ({ command }))],
  ...(report === undefined ? {} : { report }),
});
const delegated = new Chat()
  .user("Why does image optimization rerun on every deploy?")
  .assistant(({ writer }) => {
    const agent = writer.tool("researchAgent", { input: { task: "Find out why image optimization reruns on every deploy." } }).sleep(600);
    agentSteps.forEach((_, index) => agent.output(agentRun(index), { preliminary: true }).sleep(1000));
    agent
      .output(agentRun(agentSteps.length, "The cache is keyed on the commit SHA, so every deploy misses it and optimizes all 1,240 images again."))
      .sleep(400);
    writer.text(
      "Image optimization reruns because its cache is keyed on the commit SHA, which changes on every deploy. Key the cache on a hash of public/images instead, and unchanged images will be skipped.",
    );
  });

const checks = [
  { command: "pnpm lint", output: ["> acme-chat@0.1.0 lint", "> eslint ."] },
  {
    command: "pnpm test",
    output: [
      "> acme-chat@0.1.0 test", "> vitest run", "", " ✓ lib/ai.test.ts (6 tests) 41ms", " ✓ components/chat.test.tsx (9 tests) 212ms", "",
      " Test Files  2 passed (2)", "      Tests  15 passed (15)",
    ],
  },
  {
    command: "pnpm build",
    output: [
      "> acme-chat@0.1.0 build", "> next build", "", "   ▲ Next.js 16.3.0", "   Creating an optimized production build ...",
      " ✓ Compiled successfully in 4.2s", " ✓ Generating static pages (12/12)", "", "Route (app)                Size  First Load JS",
      "┌ ○ /                     1.9 kB       112 kB", "└ ƒ /api/chat              141 B       102 kB",
    ],
  },
];
const build = new Chat()
  .user("Run the checks, then build the app.")
  .assistant(({ writer }) => {
    for (const { command, output } of checks) {
      const tool = writer.tool("runCommand", { input: { command } });
      // The output streams as data under the command, beside the call.
      output.forEach((_, index) => writer.data("terminal", command, { output: output.slice(0, index + 1).join("\n") }).sleep(200));
      tool.output({ exitCode: 0 });
    }
    writer.text("Lint and tests pass, and the build compiled both routes.");
  });
const lintOutput = `> acme-chat@0.1.0 lint
> eslint .

app/api/chat/route.ts
  14:7  error  'model' is assigned a value but never used  no-unused-vars

components/chat.tsx
  42:5  error  React Hook useEffect has a missing dependency: 'messages'  react-hooks/exhaustive-deps

✖ 2 problems (2 errors, 0 warnings)

ELIFECYCLE  Command failed with exit code 1.`;

const checkout = new Chat()
  .user("Run the checkout tests.")
  .assistant(({ writer }) => {
    const suites: ReadonlyArray<Suite> = [
      {
        name: "cart.test.ts",
        tests: [
          { name: "adds an item", status: "passed" },
          { name: "removes an item", status: "passed" },
          { name: "applies a discount code", status: "passed" },
        ],
      },
      {
        name: "payment.test.ts",
        tests: [
          { name: "charges the saved card", status: "passed" },
          {
            name: "retries a declined card",
            status: "failed",
            error: "Expected 2 charge attempts, received 1\n  at Object.<anonymous> (src/payment.test.ts:58:22)",
          },
        ],
      },
    ];
    writer.tool("runTests", { input: { command: "pnpm test checkout" } }).sleep(1500).output({ suites });
    writer.text("One test failed. The payment client does not retry a declined card, so the second charge attempt never happens.");
  });
const userSuites: ReadonlyArray<Suite> = [
  {
    name: "auth.test.ts",
    tests: [
      { name: "logs in with valid credentials", status: "passed" },
      { name: "rejects an invalid password", status: "passed" },
      { name: "refreshes an expired token", status: "passed" },
    ],
  },
  {
    name: "user-api.test.ts",
    tests: [
      { name: "creates a user", status: "passed" },
      {
        name: "updates a user profile",
        status: "failed",
        error: "Expected status 200, received 500\n  at Object.<anonymous> (src/user-api.test.ts:45:12)",
      },
      { name: "deletes a user", status: "skipped" },
    ],
  },
  {
    name: "db.test.ts",
    tests: [
      { name: "connects to the database", status: "passed" },
      {
        name: "times out a slow query",
        status: "failed",
        error: "Exceeded timeout of 5000 ms for a test.\n  at Object.<anonymous> (src/db.test.ts:22:3)",
      },
    ],
  },
];

const seedStack = `TypeError: Cannot read properties of undefined (reading 'email')
    at seedUsers (prisma/seed.ts:27:34)
    at main (prisma/seed.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)
    at Module.load (node:internal/modules/cjs/loader:1289:32)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`;
const seed = new Chat()
  .user("Reset the database and seed it.")
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "pnpm prisma migrate reset --skip-seed" } }).sleep(900).output({
      stdout: `Database reset successful

The following migrations have been applied:

migrations/
  └─ 20260912_init/
  └─ 20260920_add_profiles/`,
    });
    writer.tool("runCommand", { input: { command: "pnpm prisma db seed" } }).sleep(1200).error(seedStack);
    writer.text("The migrations ran, but the seed failed in seedUsers. One fixture has no profile, so profile.email is undefined.");
  });
const invoiceStack = `TypeError: Cannot read properties of undefined (reading 'total')
    at formatInvoice (app/lib/billing.ts:42:31)
    at InvoiceRow (app/components/invoice-row.tsx:18:12)
    at renderWithHooks (node_modules/react-dom/cjs/react-dom.development.js:14985:18)
    at beginWork (node_modules/react-dom/cjs/react-dom.development.js:19049:16)
    at performUnitOfWork (node_modules/react-dom/cjs/react-dom.development.js:22776:12)
    at workLoopSync (node_modules/react-dom/cjs/react-dom.development.js:22707:5)`;

const astro = new Chat()
  .user("How do I start an Astro project with pnpm?")
  .assistant(({ writer }) => {
    writer.text("Run pnpm create astro@latest and follow the prompts. It scaffolds the project and installs the dependencies.");
    writer.sourceUrl({ url: "https://docs.astro.build/en/install-and-setup/", title: "Install Astro | docs.astro.build" });
    writer.sourceUrl({ url: "https://www.npmjs.com/package/create-astro", title: "create-astro | npmjs.com" });
    writer.sourceUrl({ url: "https://docs.astro.build/en/install-and-setup/", title: "Install Astro | docs.astro.build" });
    writer.sourceUrl({ url: "https://pnpm.io/cli/create", title: "pnpm create | pnpm.io" });
  });

// --- file-tree, inline-citation ---

const files: ReadonlyArray<FileNode> = [
  {
    type: "folder", name: "app", path: "app",
    children: [{ type: "file", name: "layout.tsx", path: "app/layout.tsx" }, { type: "file", name: "page.tsx", path: "app/page.tsx" }],
  },
  {
    type: "folder", name: "components", path: "components",
    children: [
      {
        type: "folder", name: "ui", path: "components/ui",
        children: [{ type: "file", name: "button.tsx", path: "components/ui/button.tsx" }],
      },
      { type: "file", name: "login-form.tsx", path: "components/login-form.tsx" },
    ],
  },
];

const citations = {
  streaming: {
    url: "https://nextjs.org/docs/app/getting-started/linking-and-navigating#streaming",
    title: "Linking and Navigating",
    description: "How the App Router streams a route to the browser.",
  },
  suspense: {
    url: "https://react.dev/reference/react/Suspense",
    title: "<Suspense>",
    description: "Display a fallback until its children have finished loading.",
  },
  serverComponents: {
    url: "https://react.dev/reference/rsc/server-components",
    title: "Server Components",
    description: "Components that render ahead of time, on the server.",
  },
  loading: {
    url: "https://nextjs.org/docs/app/api-reference/file-conventions/loading",
    title: "loading.js",
    description: "Show an instant loading state for a route segment.",
  },
  chunked: {
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Transfer-Encoding",
    title: "Transfer-Encoding",
    description: "Send a response as a series of chunks.",
  },
} satisfies Record<string, CitationSource>;

// --- chat, checkpoint ---

const thread = new Chat()
  .user("Add a dark mode toggle to the settings page.")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning(
      "I need to know how themes are set up before I add a toggle. If next-themes is already in the layout, the toggle only has to call setTheme.",
    );
    writer.sleep(400);
    writer.tool("runCommand", { input: { command: "rg -l ThemeProvider app" } }).sleep(800).output({ stdout: "app/layout.tsx" });
    writer.sleep(500).text(`next-themes is already set up in \`app/layout.tsx\`, so the toggle only has to call \`setTheme\`.

**Changes**

- Added \`components/mode-toggle.tsx\` with a Light and Dark option.
- Put \`<ModeToggle />\` next to the Appearance heading in \`app/settings/page.tsx\`.

\`\`\`tsx
const { setTheme } = useTheme()
\`\`\`
`);
  })
  .user("Make it follow the system setting by default.")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning("The default theme lives on the ThemeProvider. I should check what it is set to now.");
    writer.sleep(400);
    writer
      .tool("runCommand", { input: { command: "rg -n defaultTheme app/layout.tsx" } })
      .sleep(800)
      .output({ stdout: '12:  <ThemeProvider attribute="class" defaultTheme="light">' });
    writer.sleep(500).text(`It was set to \`light\`. I updated the \`ThemeProvider\` in \`app/layout.tsx\`:

\`\`\`tsx
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
\`\`\`

New visitors now get the theme from their OS. The toggle also has a **System** option, so anyone who picked Light or Dark can switch back.
`);
  })
  .user("Run the build before I ship it.")
  .sleep(600)
  .assistant(({ writer }) => {
    writer.tool("runCommand", { input: { command: "pnpm build" } }).sleep(1600).output({
      stdout: "▲ Next.js 16.0.0\n\n✓ Compiled successfully in 4.2s\n✓ Linting and checking validity of types\n✓ Generating static pages (12/12)",
    });
    writer.sleep(500).text(`The build passes, so it is ready to ship.

- Compiled in **4.2s**.
- No lint or type errors.
- Generated all **12** static pages.
`);
  });

const renamed = new Chat()
  .user("Rename the button component to action.")
  .assistant(({ writer }) => {
    writer.text("Renamed Button to Action in components/ui/button.tsx.");
    writer.data("checkpoint", "rename", { label: "Button renamed" });
  })
  .user("Update the docs to match.")
  .assistant(({ writer }) => writer.text("Updated the Button page to say Action."));

// --- message ---

const dialogReply = `Install Dialog, then open it from the gear button in \`site-header.tsx\`.

\`\`\`bash
npx shadcn@latest add dialog
\`\`\`

Wrap the button in a \`DialogTrigger\` and put the settings form in \`DialogContent\`. Focus moves into the dialog when it opens, and **Esc** closes it.`;

const TurnMessage = UiSchema.TaggedEnum({
  ChangedTip: { tip: Schema.NullOr(Schema.String) },
  ClickedCopy: {},
  SettledCopy: { copied: Schema.Boolean },
  ElapsedCopied: {},
  ClickedFeedback: { feedback: Schema.Literals(["like", "dislike"]) },
});
const CopyReply = Command.make("CopyReply", {}, () =>
  Effect.tryPromise(() => navigator.clipboard.writeText(dialogReply)).pipe(
    Effect.match({
      onSuccess: () => TurnMessage.SettledCopy({ copied: true }),
      onFailure: () => TurnMessage.SettledCopy({ copied: false }),
    }),
  ),
);
const ShowCopied = Command.make("ShowCopiedReply", {}, () => Effect.as(Effect.sleep("2 seconds"), TurnMessage.ElapsedCopied()));

const MessageDemo = Html.component({
  name: "MessagePatternDemo",
  model: Schema.Struct({
    tip: Schema.NullOr(Schema.String),
    copied: Schema.Boolean,
    feedback: Schema.NullOr(Schema.Literals(["like", "dislike"])),
  }),
  message: TurnMessage,
}).make({
  init: () => ({ tip: null, copied: false, feedback: null }),
  update: {
    ChangedTip: ($, { tip }) => $.evolve({ tip }),
    ClickedCopy: ($) => $.run(CopyReply.make()),
    SettledCopy: ($, { copied }) => (copied ? $.evolve({ copied }).run(ShowCopied.make()) : $.model),
    ElapsedCopied: ($) => $.evolve({ copied: false }),
    ClickedFeedback: ($, { feedback }) => $.evolve({ feedback: $.model.feedback === feedback ? null : feedback }),
  },
  view: (h, { copied, feedback, tip }) => {
    const tooltip = (id: string) => ({
      id,
      open: tip === id,
      onOpenChange: (open: boolean) => TurnMessage.ChangedTip({ tip: open ? id : tip === id ? null : tip }),
    });
    return h.div.class("mx-auto flex w-full max-w-md flex-col gap-8 py-6 text-sm").children(
      UserMessage(h, {
        text: "How do I add a settings dialog? It should open from the gear icon in the header.",
        class: "gap-2",
        footer: MessageFooter(h).children(
          MessageAction(h, { label: "Copy", icon: Copy, ...tooltip("copy-question") }),
          MessageAction(h, { label: "Edit", icon: Pencil, ...tooltip("edit") }),
        ),
      }),
      AssistantMessage(h, {
        class: "gap-2",
        children: [
          Markdown(h, { text: dialogReply }),
          MessageFooter(h, { class: "px-0" }).children(
            MessageAction(h, { label: copied ? "Copied" : "Copy", icon: copied ? Check : Copy, onPress: TurnMessage.ClickedCopy(), ...tooltip("copy") }),
            MessageAction(h, {
              label: "Good response", icon: ThumbsUp, pressed: feedback === "like",
              onPress: TurnMessage.ClickedFeedback({ feedback: "like" }), ...tooltip("like"),
            }),
            MessageAction(h, {
              label: "Bad response", icon: ThumbsDown, pressed: feedback === "dislike",
              onPress: TurnMessage.ClickedFeedback({ feedback: "dislike" }), ...tooltip("dislike"),
            }),
            MessageAction(h, { label: "Retry", icon: RefreshCcw, ...tooltip("retry") }),
          ),
        ],
      }),
    );
  },
}) as unknown as Demo;

// --- model-selector, prompt-input, suggestion ---

const providers: ReadonlyArray<ModelProvider> = [
  { name: "OpenAI", models: [{ id: "gpt-5", name: "GPT-5" }, { id: "gpt-5-mini", name: "GPT-5 mini" }] },
  { name: "Anthropic", models: [{ id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5" }, { id: "claude-haiku-4-5", name: "Claude Haiku 4.5" }] },
];
const efforts = [{ id: "low", name: "Low" }, { id: "medium", name: "Medium" }, { id: "high", name: "High" }];

const PromptMessage = UiSchema.TaggedEnum({
  Patched: { patch: Schema.Any },
  Submitted: {},
  ClickedAttach: {},
  PickedFiles: { names: Schema.Array(Schema.String) },
});
const PromptInputDemo = Html.component({
  name: "PromptInputDemo",
  model: Schema.Struct({
    text: Schema.String,
    files: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
    /** Names the next file. */
    picked: Schema.Number,
    model: Schema.String,
    effort: Schema.String,
    open: Schema.NullOr(Schema.Literals(["model", "effort"])),
  }),
  message: PromptMessage,
}).make({
  init: () => ({ text: "", files: [], picked: 0, model: "gpt-5", effort: "medium", open: null }),
  update: {
    Patched: ($, { patch }) => $.evolve(patch),
    Submitted: ($) => ($.model.text.trim() === "" ? $.model : $.evolve({ text: "", files: [] })),
    ClickedAttach: ($) =>
      $.run(HtmlFiles.pick(({ files }) => PromptMessage.PickedFiles({ names: files.map((file) => file.name) }), { multiple: true })),
    PickedFiles: ($, { names }) =>
      $.evolve({
        files: [...$.model.files, ...names.map((name, index) => ({ id: `file-${$.model.picked + index}`, name }))],
        picked: $.model.picked + names.length,
      }),
  },
  view: (h, model) => {
    const set = (patch: Partial<typeof model>) => PromptMessage.Patched({ patch });
    return h.div.class("mx-auto w-full max-w-lg py-6").children(
      PromptInput(h, {
        t,
        value: model.text,
        canSend: model.text.trim() !== "",
        files: model.files,
        onUpdate: (text) => set({ text }),
        onSubmit: PromptMessage.Submitted(),
        onAttach: PromptMessage.ClickedAttach(),
        onRemove: (id) => set({ files: model.files.filter((file) => file.id !== id) }),
        children: ModelSelector(h, {
          t,
          providers, efforts, model: model.model, effort: model.effort, open: model.open,
          onOpenChange: (open) => set({ open }),
          onChange: (picked) => set({ ...picked, open: null }),
        }),
      }),
    );
  },
}) as unknown as Demo;

const suggestions: Record<string, string> = {
  "Add a dark mode toggle": "Added a ModeToggle to the site header. It calls setTheme from next-themes.",
  "Fix the failing build": "The build failed on a missing import in app/page.tsx. I added it and the build passes.",
  "Write tests for the form": "Added four tests in signup-form.test.tsx. They cover the empty, invalid and valid states.",
  "Upgrade to Next.js 16": "Ran the codemod and bumped next to 16. Two routes needed async params, so I updated them.",
  "Add a loading state": "Added a loading.tsx to the dashboard route. It shows skeletons while the data loads.",
  "Find unused dependencies": "Three packages are not imported anywhere: lodash, moment and classnames. Should I remove them?",
};

const chatDemoOf = (...args: Parameters<typeof chatDemo>) => chatDemo(...args) as unknown as Demo;

/** shadcn's AI Elements: patterns made of the components, by their name in the URL. */
export const aiElements: ReadonlyArray<readonly [name: string, entry: Entry]> = Object.entries<Entry>({
  "chain-of-thought": {
    title: "Chain of Thought",
    description: "Displays a summary that expands into the steps an agent took.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("ChainOfThought", {
          chat: research,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const steps = message.parts.filter((part): part is ToolPart => part.type === "tool");
              return [
                steps.length > 0 && ChainOfThought(h, { id: message.id, steps, streaming, answering: messageText(message) !== "", rows: api.rows }),
                reply(h, message),
              ];
            }),
        }),
      },
      {
        name: "Search Results",
        demo: demo("ChainOfThoughtResults", { open: {} as Record<string, boolean> }, (h, { open }, set) =>
          h.div.class("w-full max-w-sm").children(
            Trace(h).children(
              collapsibleRow(h, { isOpen: (id, initial) => open[id] ?? initial, toggle: (id, value) => set({ open: { [id]: value } }) }, {
                id: "search",
                initial: true,
                line: row(h, { icon: Globe, title: "Searched the web for next.js image cache key" }),
                class: "flex flex-wrap gap-1.5",
                content: ["nextjs.org", "vercel.com"].map((host) => Badge(h, { variant: "secondary" }).children(host)),
              }),
            ),
          ),
        ),
      },
    ],
  },
  chat: {
    title: "Chat",
    description: "The thread. Message Scroller keeps your place while the reply streams.",
    examples: [
      {
        name: "Default",
        flush: true,
        demo: chatDemo("Chat", {
          chat: thread,
          messages: [],
          fallback: "This demo only knows the scripted turns. Press reset to start over.",
          extra: { draft: null as string | null, scroll: { start: false, end: false }, tip: false, menu: false },
          view: (h, api) => {
            const { busy, extra, messages, next } = api;
            const text = extra.draft ?? (next ? messageText(next) : "");
            const canSend = text.trim() !== "" && !busy;
            const submit = !canSend
              ? api.patch({})
              : extra.draft === null && next !== undefined
                ? api.send(next)
                : api.type(text.trim());
            return h.div.class("flex h-200 max-h-[calc(100svh-6rem)] w-full flex-col gap-4").children(
              h.div.class("flex items-start justify-between gap-4 p-8 pb-4").children(
                h.div.class("flex flex-col gap-1").children(
                  h.div.class("font-medium").children("New Thread"),
                  h.div.class("text-sm text-muted-foreground").children("Ask the agent to change your code."),
                ),
                Tooltip(h, {
                  props: { ...tooltipProps, open: extra.tip },
                  onEmit: { RequestedOpen: () => api.patch({ tip: true }), RequestedClose: () => api.patch({ tip: false }) },
                  view: (tooltip) =>
                    h.div.children(
                      TooltipTrigger(h, tooltip, Button(h, { variant: "outline", size: "icon", disabled: busy, onPress: api.replace([]) }))
                        .attr("aria-label", "Reset conversation")
                        .children(Icon(h, RotateCw)),
                      TooltipContent(h, tooltip).children(h.p.children("Reset")),
                    ),
                }),
              ),
              h.div.class("min-h-0 flex-1").children(
                ChatThread(h, {
                  t,
                  messages, busy, streaming: api.streaming, rows: api.rows,
                  scroller: { state: extra.scroll, onChange: (scroll) => api.patch({ scroll }) },
                }),
              ),
              h.div.class("p-8 pt-0").children(
                h.form.class("w-full").on("submit", submit).children(
                  InputGroup(h, { class: promptGroupClass }).children(
                    promptTextarea(h, {
                      t,
                      value: text, placeholder: "Ask the agent...", class: "min-h-14",
                      onUpdate: (draft) => api.patch({ draft }), onSubmit: submit,
                    }),
                    InputGroupAddon(h, { align: "block-end", class: "pt-1" }).children(
                      DropdownMenu(h, {
                        props: {
                          ...dropdownMenuProps, side: "top", open: extra.menu,
                          items: [
                            { value: "files", label: "Add Photos & Files" },
                            { value: "research", label: "Deep Research" },
                            { value: "web", label: "Web Search" },
                          ],
                        },
                        onEmit: menuEvents((menu) => api.patch({ menu })),
                        view: (menu) =>
                          h.div.class("contents").children(
                            DropdownMenuTrigger(h, menu, InputGroupButton(h, { type: "button", size: "icon-sm", variant: "outline" }))
                              .attr("aria-label", "Add context")
                              .children(Icon(h, Plus)),
                            DropdownMenuContent(h, menu, { class: "w-44" }).children(
                              DropdownMenuItem(h, menu, { value: "files" }).children(Icon(h, Paperclip), "Add Photos & Files"),
                              DropdownMenuSeparator(h, menu),
                              DropdownMenuItem(h, menu, { value: "research" }).children(Icon(h, Telescope), "Deep Research"),
                              DropdownMenuItem(h, menu, { value: "web" }).children(Icon(h, Globe), "Web Search"),
                            ),
                          ),
                      }),
                      InputGroupButton(h, { type: "submit", variant: "default", size: "icon-sm", disabled: !canSend, class: "ml-auto" }).children(
                        Icon(h, ArrowUp),
                        h.span.class("sr-only").children("Send"),
                      ),
                    ),
                  ),
                ),
              ),
            );
          },
        }) as unknown as Demo,
      },
    ],
  },
  checkpoint: {
    title: "Checkpoint",
    description: "Marks a point in the conversation you can return to.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Checkpoint", {
          chat: renamed,
          view: (h, api) => {
            const { busy, messages, next } = api;
            return h.div.class("flex min-h-72 w-full max-w-sm flex-col gap-4 py-6 text-sm").children(
              messages.flatMap((message, index) => {
                const [checkpoint] = dataParts<{ label: string }>(message, "checkpoint");
                return [
                  h.div.key(message.id).class("contents").children(
                    message.role === "user"
                      ? UserMessage(h, { text: messageText(message) })
                      : AssistantMessage(h, { class: "", children: reply(h, message) }),
                  ),
                  checkpoint &&
                    h.div.key(checkpoint.id).class("contents").children(
                      Checkpoint(h, {
                        label: checkpoint.data.label,
                        onRestore: index < messages.length - 1 ? api.replace(messages.slice(0, index + 1)) : undefined,
                      }),
                    ),
                ];
              }),
              !busy && next !== undefined &&
                Button(h, { variant: "outline", size: "sm", class: "mt-auto self-start", onPress: api.send(next) }).children("Continue"),
            );
          },
        }),
      },
    ],
  },
  confirmation: {
    title: "Confirmation",
    description: "Asks for approval before a tool runs.",
    examples: [{ name: "Default", demo: approval("Confirmation") }],
  },
  context: {
    title: "Context",
    description: "How much of the context window the conversation has used.",
    examples: [
      {
        name: "Default",
        demo: demo("Context", { open: false }, (h, { open }, set) =>
          h.div.class("flex justify-center py-12").children(
            Context(h, { t, usage: { input: 8420, output: 1260, reasoning: 980, limit: 128000 }, open, onOpenChange: (open) => set({ open }) }),
          ),
        ),
      },
    ],
  },
  "document-search": {
    title: "Document Search",
    description: "Expand a search to read the matching passages.",
    examples: [
      {
        name: "Default",
        demo: rowsDemo("DocumentSearch", (h, rows) =>
          Trace(h).children(
            SearchDocumentsTool(h, {
              id: "search",
              rows,
              streaming: false,
              part: {
                type: "tool", name: "searchDocuments", id: "search", state: "output-available",
                input: { query: "Hubble optics" },
                output: { results: [{ title: "Hubble Space Telescope · p. 1", description: "The primary mirror measures 2.4 meters across." }] },
              },
            }),
          ),
        ),
      },
    ],
  },
  "file-tree": {
    title: "File Tree",
    description: "The files the agent changed, as a folder tree.",
    examples: [
      {
        name: "Default",
        demo: demo("FileTree", { selected: "components/ui/button.tsx", open: {} as Record<string, boolean> }, (h, { open, selected }, set) =>
          h.div.class("flex w-full max-w-xs flex-col py-6 text-sm").children(
            FileTree(h, {
              nodes: files,
              selected,
              onSelect: (selected) => set({ selected }),
              rows: { isOpen: (id, initial) => open[id] ?? initial, toggle: (id, value) => set({ open: { ...open, [id]: value } }) },
            }),
          ),
        ),
      },
    ],
  },
  "inline-citation": {
    title: "Inline Citation",
    description: "A source in the sentence that opens on hover.",
    examples: [
      {
        name: "Default",
        demo: demo("InlineCitation", { open: null as string | null }, (h, { open }, set) => {
          const cite = (id: keyof typeof citations) =>
            InlineCitation(h, {
              source: citations[id],
              open: open === id,
              onOpenChange: (value) => set(value ? { open: id } : open === id ? { open: null } : {}),
            });
          return h.div.class("mx-auto flex max-w-sm flex-col gap-3 py-6 text-sm leading-relaxed").children(
            h.p.children("Next.js streams a route in chunks, so the page shows up before every request finishes. ", cite("streaming")),
            h.p.children(
              "Wrap a slow part of the page in a Suspense boundary and React sends the fallback first. When the data resolves, the finished HTML streams into the same response and replaces the fallback, with no extra request from the browser. ",
              cite("suspense"),
              " Server Components help here, because their code never ships to the browser. ",
              cite("serverComponents"),
            ),
            h.p.children(
              "A loading.tsx file does the same for a whole route segment. ",
              cite("loading"),
              " It all runs over chunked transfer encoding, so there is nothing extra to set up. ",
              cite("chunked"),
            ),
          );
        }),
      },
    ],
  },
  message: {
    title: "Message",
    description: "One turn. The person's message, and the agent's reply with its actions.",
    examples: [{ name: "Default", demo: MessageDemo }],
  },
  "model-selector": {
    title: "Model Selector",
    description: "Two menus. One picks the model the agent runs, the other picks how hard it thinks.",
    examples: [
      {
        name: "Default",
        demo: demo(
          "ModelSelector",
          { text: "", model: "gpt-5", effort: "medium", open: null as ModelSelectorOpen },
          (h, model, set) =>
            h.div.class("mx-auto w-full max-w-lg py-6").children(
              PromptInput(h, {
                t,
                value: model.text,
                canSend: model.text.trim() !== "",
                onUpdate: (text) => set({ text }),
                onSubmit: set(model.text.trim() === "" ? {} : { text: "" }),
                children: ModelSelector(h, {
                  t,
                  providers, efforts, model: model.model, effort: model.effort, open: model.open,
                  onOpenChange: (open) => set({ open }),
                  onChange: (picked) => set({ ...picked, open: null }),
                }),
              }),
            ),
        ),
      },
    ],
  },
  plan: {
    title: "Plan",
    description: "Displays the steps the agent plans to take, and how far it has got.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Plan", {
          chat: migration,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => [
              ...dataParts<PlanData>(message, "plan").map(({ data }) =>
                Trace(h).children(Plan(h, { id: message.id, plan: data, streaming, rows: api.rows })),
              ),
              reply(h, message),
            ]),
        }),
      },
      {
        name: "Details",
        demo: rowsDemo("PlanDetails", (h, rows) =>
          Trace(h).children(
            Plan(h, {
              id: "plan",
              rows,
              streaming: false,
              description: "Store the theme in a cookie so the server renders the right one and the page does not flash on load.",
              plan: {
                title: "Plan: add dark mode",
                steps: [
                  "Add a dark variant to the theme tokens",
                  "Read the theme from a cookie on the server",
                  "Add a toggle to the settings page",
                  "Check contrast on the charts",
                ].map((title, index) => ({ title, status: index === 0 ? "done" : "pending" })),
              },
            }),
          ),
        ),
      },
    ],
  },
  "prompt-input": {
    title: "Prompt Input",
    description: "A message field with attachments and a send button.",
    examples: [{ name: "Default", demo: PromptInputDemo }],
  },
  queue: {
    title: "Queue",
    description: "Displays the agent's todo list, split into what is left and what is done.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Queue", {
          chat: todoList,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const todos = toolParts(message, "writeTodos").at(-1)?.input.todos;
              return [todos && Queue(h, { id: message.id, todos, streaming, rows: api.rows }), reply(h, message)];
            }),
        }),
      },
      {
        name: "Descriptions",
        demo: rowsDemo("QueueDescriptions", (h, rows) =>
          Queue(h, {
            id: "queue",
            rows,
            streaming: false,
            completedOpen: false,
            todos: [
              { content: "Write the migration guide", description: "Cover the renamed props and the new data attributes.", status: "completed" },
              { content: "Add a changeset", status: "completed" },
              { content: "Fix the focus ring on the select trigger", description: "It is clipped by overflow-hidden on the field.", status: "pending" },
              { content: "Update the registry snapshots", status: "pending" },
              { content: "Add tests for the combobox", description: "Typing, clearing and keyboard selection.", status: "pending" },
            ],
          }),
        ),
      },
    ],
  },
  reasoning: {
    title: "Reasoning",
    description: "Displays the agent's thinking as it streams.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Reasoning", {
          chat: slowDeploy,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => [
              ...message.parts.flatMap((part, index) => {
                if (part.type !== "reasoning") return [];
                const running = streaming && part.state === "streaming";
                return [
                  Trace(h).children(
                    Reasoning(h, {
                      t,
                      id: `${message.id}/${index}`, text: part.text, running, rows: api.rows,
                      initial: running || api.settled, icon: false, title: "Thought for 5s",
                    }),
                  ),
                ];
              }),
              reply(h, message),
            ]),
        }),
      },
      {
        name: "Duration",
        demo: rowsDemo("ReasoningDuration", (h, rows) =>
          Trace(h).children(
            Reasoning(h, {
              t,
              id: "reasoning",
              rows,
              running: false,
              description: "12s",
              text: "The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it reruns on every deploy because the cache key includes the commit hash.",
            }),
          ),
        ),
      },
    ],
  },
  sources: {
    title: "Sources",
    description: "Displays the links the agent used for a reply.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Sources", {
          chat: astro,
          view: (h, api) =>
            transcript(h, api, (message) => {
              const sources = sourcesOf(message);
              return [reply(h, message), sources.length > 0 && Sources(h, { id: message.id, sources, rows: api.rows })];
            }),
        }),
      },
    ],
  },
  "stack-trace": {
    title: "Stack Trace",
    description: "Displays a failed tool call and its stack frames.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("StackTrace", {
          chat: seed,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const calls = toolParts(message, "runCommand");
              return [
                calls.length > 0 && Trace(h).children(
                  calls.map((part) =>
                    part.state === "output-error"
                      ? StackTrace(h, { id: `${message.id}/${part.id}`, stack: part.errorText ?? "", rows: api.rows })
                      : RunCommandTool(h, { t, part, streaming, rows: api.rows }),
                  ),
                ),
                reply(h, message),
              ];
            }),
        }),
      },
      {
        name: "Frame Links",
        demo: rowsDemo("StackTraceFrames", (h, rows) => Trace(h).children(StackTrace(h, { id: "stack", stack: invoiceStack, icon: CircleX, rows }))),
      },
    ],
  },
  subagent: {
    title: "Subagent",
    description: "Displays a subagent run, with its tool calls and result.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Subagent", {
          chat: delegated,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => [
              ...toolParts(message, "researchAgent").map((part) =>
                Trace(h).children(Subagent(h, { id: `${message.id}/${part.id}`, name: "the research subagent", part, streaming, rows: api.rows })),
              ),
              reply(h, message),
            ]),
        }),
      },
      {
        name: "Running",
        demo: rowsDemo("SubagentRunning", (h, rows) =>
          Trace(h).children(
            Subagent(h, {
              id: "agent", name: "the research agent", streaming: true, plain: true, rows,
              part: { state: "output-available", preliminary: true, output: agentRun(1) },
            }),
          ),
        ),
      },
      {
        name: "Details",
        demo: rowsDemo("SubagentDetails", (h, rows) =>
          Trace(h).children(
            Subagent(h, {
              id: "agent", name: "the research agent", description: "48s", streaming: false, plain: true, rows,
              part: { state: "output-available", output: { steps: agentSteps.slice(0, 2), report: "The cache is keyed on the commit SHA." } },
              details: [
                h.div.class("flex flex-wrap gap-1.5").children(
                  Badge(h, { variant: "secondary" }).children("anthropic/claude-sonnet-4.5"),
                  Badge(h, { variant: "outline", class: "font-mono" }).children("runCommand"),
                ),
                h.p.children("Find out why image optimization reruns on every deploy."),
              ],
            }),
          ),
        ),
      },
    ],
  },
  suggestion: {
    title: "Suggestion",
    description: "A short prompt you can send to the agent in one click.",
    examples: [
      {
        name: "Default",
        demo: demo("Suggestion", { text: "", turn: null as string | null }, (h, { text, turn }, set) =>
          h.div.class("mx-auto flex w-full max-w-lg min-w-0 flex-col gap-6 py-6 text-sm").children(
            turn !== null &&
              h.div.class("flex flex-col gap-4").children(
                UserMessage(h, { text: turn }),
                AssistantMessage(h, { class: "", children: h.p.children(suggestions[turn] ?? "This demo only knows the suggestions. Pick one.") }),
              ),
            h.div.class("flex flex-col gap-2").children(
              Suggestions(h, { suggestions: Object.keys(suggestions), onSelect: (turn) => set({ turn, text: "" }) }),
              PromptInput(h, {
                t,
                value: text,
                canSend: text.trim() !== "",
                sendClass: "ml-auto",
                onUpdate: (text) => set({ text }),
                onSubmit: set(text.trim() === "" ? {} : { turn: text.trim(), text: "" }),
              }),
            ),
          ),
        ),
      },
    ],
  },
  task: {
    title: "Task",
    description: "Displays the steps the agent takes, as it takes them.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Task", {
          chat: metadata,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const tasks = dataParts<TaskData>(message, "task");
              return [
                tasks.length > 0 && Trace(h).children(
                  tasks.map(({ data, id }) => Task(h, { id: `${message.id}/${id}`, task: data, streaming, rows: api.rows })),
                ),
                reply(h, message),
              ];
            }),
        }),
      },
    ],
  },
  terminal: {
    title: "Terminal",
    description: "Displays a command the agent runs, with its output as it streams.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Terminal", {
          chat: build,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const calls = toolParts(message, "runCommand");
              const outputs = dataParts<{ output: string }>(message, "terminal");
              return [
                calls.length > 0 && Trace(h).children(
                  calls.map((part, index) =>
                    Terminal(h, {
                      id: `${message.id}/${part.id}`,
                      part,
                      output: outputs.find(({ id }) => id === part.input.command)?.data.output ?? "",
                      streaming,
                      rows: api.rows,
                      ...(api.settled ? { initial: index === calls.length - 1 } : {}),
                    }),
                  ),
                ),
                reply(h, message),
              ];
            }),
        }),
      },
      {
        name: "Exit Code",
        demo: rowsDemo("TerminalExitCode", (h, rows) =>
          Trace(h).children(
            row(h, { icon: TerminalIcon, title: "Ran pnpm install" }),
            Terminal(h, {
              id: "lint", rows, streaming: false, initial: true, output: lintOutput,
              part: command("pnpm lint", { state: "output-available", output: { exitCode: 1 } }),
            }),
          ),
        ),
      },
    ],
  },
  "test-results": {
    title: "Test Results",
    description: "Displays a test run by the agent, with its suites and failures.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("TestResults", {
          chat: checkout,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => [
              ...toolParts(message, "runTests").map((part) =>
                Trace(h).children(TestResults(h, { id: `${message.id}/${part.id}`, part, streaming, rows: api.rows })),
              ),
              reply(h, message),
            ]),
        }),
      },
      {
        name: "Suites",
        demo: rowsDemo("TestResultsSuites", (h, rows) =>
          Trace(h).children(
            TestResults(h, {
              id: "tests", rows, streaming: false, errorsOpen: false,
              part: command("pnpm test", { state: "output-available", output: { suites: userSuites } }),
            }),
          ),
        ),
      },
    ],
  },
  tool: {
    title: "Tool",
    description: "Displays a tool call the agent makes, from input to output.",
    examples: [
      {
        name: "Default",
        demo: chatDemoOf("Tool", {
          chat: tools,
          view: (h, api) =>
            transcript(h, api, (message, streaming) => {
              const calls = toolParts(message, "runCommand");
              return [
                calls.length > 0 && Trace(h).children(
                  calls.map((part) =>
                    RunCommandTool(h, {
                      t,
                      id: `${message.id}/${part.id}`, part, streaming, rows: api.rows,
                      initial: api.settled && part.state === "output-error",
                    }),
                  ),
                ),
                reply(h, message),
              ];
            }),
        }),
      },
      {
        name: "States",
        demo: rowsDemo("ToolStates", (h, rows) =>
          Trace(h).children(
            [
              command("git status --short", { state: "output-available", output: { stdout: " M app/api/chat/route.ts\n M components/chat.tsx" } }),
              command("pnpm dev", { state: "output-error", errorText: "Command timed out after 120 seconds." }),
              command("rm -rf dist", { state: "output-denied" }),
              command("pnpm test"),
            ].map((part) => RunCommandTool(h, { t, part, streaming: true, rows })),
          ),
        ),
      },
      {
        name: "Output in a Sheet",
        demo: chatDemo("ToolSheet", {
          chat: readFile,
          messages: [],
          extra: { sheet: false },
          view: (h, api) =>
            transcript(h, api, (message, streaming) => [
              ...toolParts(message, "readFile").map((part) => {
                if (part.state !== "output-available") {
                  return Trace(h).children(
                    row(h, {
                      icon: FileText,
                      status: streaming ? "running" : "error",
                      title: `${streaming ? "Reading" : "Failed to read"} ${part.input.path}`,
                    }),
                  );
                }
                const { content, path } = part.output as { content: string; path: string };
                return Trace(h).children(
                  Sheet(h, {
                    key: part.id,
                    props: { open: api.extra.sheet },
                    onEmit: popupEvents((sheet) => api.patch({ sheet })),
                    view: (sheet) =>
                      h.div.children(
                        SheetTrigger(h, sheet, h.button.class("flex w-fit max-w-full min-w-0 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50")).children(
                          TraceLine(h).children(
                            TraceIcon(h).children(Icon(h, FileText)),
                            TraceTitle(h).children(`Read ${path}`),
                            TraceIcon(h).children(Icon(h, ChevronRight)),
                          ),
                        ),
                        SheetContent(h, sheet)?.children(
                          SheetHeader(h).children(
                            SheetTitle(h, sheet, { class: "font-mono" }).children(path),
                            SheetDescription(h, sheet).children(`${content.split("\n").length} lines`),
                          ),
                          CodeBlock(h, { class: "mx-4 mb-4 w-auto" }).children(
                            CodeBlockContent(h, { lineNumbers: true }).children(content.split("\n").map((line) => CodeBlockLine(h).children(line))),
                          ),
                        ),
                      ),
                  }),
                );
              }),
              reply(h, message),
            ], "step"),
        }) as unknown as Demo,
      },
      { name: "Approval", demo: approval("ToolApproval") },
    ],
  },
});
