import { textsIn } from "@lad2/texts/texts";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  Bot, Brain, Check, ChevronRight, FileText, GitBranch, House, Inbox, Paperclip, Search, SendHorizontal, Settings, SquareTerminal, X,
} from "lucide";
import { Icon } from "#components/ui/lib/ui";
import {
  Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia,
  AttachmentTitle,
} from "#components/ui/attachment";
import { Avatar, AvatarFallback, AvatarRoot } from "#components/ui/avatar";
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "#components/ui/bubble";
import { Button } from "#components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#components/ui/card";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, carouselStart,
} from "#components/ui/carousel";
import { Chart, type ChartProps } from "#components/ui/chart";
import {
  CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle, HighlightedCode,
} from "#components/ui/code-block";
import { DirectionProvider } from "#components/ui/direction";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "#components/ui/input-group";
import { Marker, MarkerContent, MarkerIcon } from "#components/ui/marker";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerSpacer, MessageScrollerViewport,
} from "#components/ui/message-scroller";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "#components/ui/message";
import { type Question, Questionnaire } from "#components/ui/questionnaire";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "#components/ui/resizable";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuBadge, SidebarMenuItem, SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem,
  SidebarMenuTooltipButton, SidebarProvider, SidebarRail, sidebarStart, SidebarTrigger,
} from "#components/ui/sidebar";
import { Slider, SliderRoot } from "#components/ui/slider";
import { Toaster as Sonner } from "#components/ui/sonner";
import { Spinner } from "#components/ui/spinner";
import { Toaster, ToastProvider } from "#components/ui/toast";
import {
  Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleRoot, TraceCollapsibleTrigger, TraceDescription, TraceIcon,
  TraceLine, TraceTitle,
} from "#components/ui/trace";
import { type Demo, demo, type Entry } from "../demo.ts";

// The gallery is in English.
const t = textsIn("en");

const visitors = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 },
];
const devices = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
};
const browsers = [
  { browser: "chrome", visitors: 275 },
  { browser: "safari", visitors: 200 },
  { browser: "firefox", visitors: 187 },
  { browser: "edge", visitors: 173 },
  { browser: "other", visitors: 90 },
];
const browserConfig = {
  visitors: { label: "Visitors" },
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
  firefox: { label: "Firefox", color: "var(--chart-3)" },
  edge: { label: "Edge", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
};

const chart = (name: string, title: string, props: Omit<ChartProps, "label">) => ({
  name: title,
  demo: demo(`Chart${name}`, {}, (h) =>
    Card(h, { class: "w-full max-w-lg" }).children(
      CardHeader(h).children(CardTitle(h).children(title), CardDescription(h).children("January - June 2026")),
      CardContent(h).children(Chart(h, { props: { ...props, label: `${title}, January to June 2026` } })),
      CardFooter(h, { class: "text-sm text-muted-foreground" }).children("Showing total visitors for the last 6 months"),
    ),
  ),
});
const cartesian = { config: devices, data: visitors, category: "month", series: ["desktop", "mobile"], class: "h-[250px] aspect-auto" };
const round = { config: browserConfig, data: browsers, category: "browser", series: ["visitors"], class: "mx-auto aspect-square max-h-[250px]" };

const sample = `import { Html } from "effect/ui/html";

export const Hello = Html.component({
  name: "Hello",
  model: Schema.Struct({ name: Schema.String }),
}).make({
  init: () => ({ name: "world" }),
  view: (h, { name }) => h.h1(\`Hello, \${name}!\`),
});`;

const questions: ReadonlyArray<Question> = [
  {
    id: "framework",
    title: "Which framework are you using?",
    description: "Pick the one closest to your project.",
    type: "single",
    required: true,
    choices: [
      { value: "effect", label: "Effect UI", description: "Components as pure functions." },
      { value: "react", label: "React" },
      { value: "svelte", label: "Svelte" },
    ],
    custom: "Something else",
  },
  {
    id: "features",
    title: "What do you need?",
    type: "multiple",
    choices: [
      { value: "forms", label: "Forms" },
      { value: "charts", label: "Charts" },
      { value: "chat", label: "Chat" },
    ],
  },
];

const ToastMessage = UiSchema.TaggedEnum({ ClickedToast: { type: Schema.String } });
const toasts = {
  default: { title: "Event has been created", description: "Sunday, December 03, 2023 at 9:00 AM" },
  success: { title: "Changes saved", description: "Your profile is up to date." },
  info: { title: "Be at the area 10 minutes early", description: undefined },
  warning: { title: "Event start time can't be earlier than 8am", description: undefined },
  error: { title: "Event has not been created", description: "The server refused the request." },
} as const;
type ToastType = keyof typeof toasts;

/** Posts to the provider around it, which is the one its toaster draws. */
const ToastButtons = Html.component({
  name: "ToastButtons",
  model: Schema.Struct({ posted: Schema.Number }),
  message: ToastMessage,
}).make({
  init: () => ({ posted: 0 }),
  update: {
    ClickedToast: ($, { type }) => {
      const { description, title } = toasts[type as ToastType];
      return $.evolve({ posted: $.model.posted + 1 }).send(ToastProvider, {
        _tag: "RequestedAdd",
        toast: {
          id: `toast-${$.model.posted}`,
          title,
          ...(description === undefined ? {} : { description }),
          ...(type === "default" ? {} : { type }),
        },
      });
    },
  },
  view: (h) =>
    h.div.class("flex flex-wrap justify-center gap-2").children(
      Object.keys(toasts).map((type) =>
        Button(h, { variant: "outline", class: "capitalize", onPress: ToastMessage.ClickedToast({ type }) }).children(type),
      ),
    ),
});

const toaster = (name: string, view: (h: Html.H<never>) => any) =>
  Html.component({ name, model: Schema.Null, message: Schema.Never }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => view(h),
  }) as unknown as Demo;

const chat = [
  { mine: true, text: "Can you check why the deploy failed?" },
  { mine: false, text: "The build ran out of memory while it bundled the web package. I raised the limit and started it again." },
  { mine: true, text: "Thanks. How long does it take?" },
  { mine: false, text: "About three minutes. I'll tell you when it's done." },
];
const replies = [
  "The deploy finished, and all checks passed.",
  "I read the logs again. The memory peak was 1.8 GB, well under the new limit.",
  "Nothing else needs your attention right now.",
];

const nav = [
  { title: "Playground", icon: SquareTerminal, items: ["History", "Starred", "Settings"] },
  { title: "Models", icon: Bot, items: [] },
  { title: "Inbox", icon: Inbox, items: [], badge: "24" },
  { title: "Settings", icon: Settings, items: [] },
];

const upload = [
  { name: "sales-dashboard.pdf", detail: "2.4 MB", state: "done" as const },
  { name: "workspace.png", detail: "Uploading 64%", state: "uploading" as const },
  { name: "notes.txt", detail: "Upload failed", state: "error" as const },
];

export const largerComponents = {
  attachment: {
    title: "Attachment",
    description: "Displays a file with its state and actions.",
    examples: (["horizontal", "vertical"] as const).map((orientation) => ({
      name: orientation === "horizontal" ? "Default" : "Vertical",
      demo: demo(`Attachment${orientation}`, { removed: [] as ReadonlyArray<string> }, (h, { removed }, set) =>
        AttachmentGroup(h, { class: orientation === "horizontal" ? "flex-col" : "" }).children(
          upload
            .filter(({ name }) => !removed.includes(name))
            .map(({ detail, name, state }) =>
              Attachment(h, { state, orientation }).key(name).children(
                AttachmentMedia(h).children(state === "uploading" ? Spinner(h) : Icon(h, FileText)),
                AttachmentContent(h).children(AttachmentTitle(h).children(name), AttachmentDescription(h).children(detail)),
                AttachmentActions(h).children(
                  AttachmentAction(h, { onPress: set({ removed: [...removed, name] }) }).attr("aria-label", `Remove ${name}`).children(Icon(h, X)),
                ),
              ),
            ),
          removed.length > 0 && Button(h, { variant: "link", size: "sm", onPress: set({ removed: [] }) }).children("Put them back"),
        ),
      ),
    })),
  },
  bubble: {
    title: "Bubble",
    description: "A chat bubble with variants, grouping and reactions.",
    examples: [
      {
        name: "Default",
        demo: demo("Bubble", {}, (h) =>
          h.div.class("flex w-full max-w-md flex-col gap-6").children(
            BubbleGroup(h).children(
              Bubble(h, { variant: "secondary" }).children(BubbleContent(h).children("Are we still on for lunch?")),
              Bubble(h, { variant: "secondary" }).children(
                BubbleContent(h).children("I found a place near the office."),
                BubbleReactions(h, { align: "end" }).children(h.span("👍")),
              ),
            ),
            Bubble(h, { align: "end" }).children(BubbleContent(h).children("Yes! See you at noon.")),
          ),
        ),
      },
      {
        name: "Variants",
        demo: demo("BubbleVariants", {}, (h) =>
          h.div.class("flex w-full max-w-md flex-col gap-3").children(
            (["default", "secondary", "muted", "tinted", "outline", "ghost", "destructive"] as const).map((variant) =>
              Bubble(h, { variant }).children(BubbleContent(h).children(`The ${variant} variant`)),
            ),
          ),
        ),
      },
    ],
  },
  carousel: {
    title: "Carousel",
    description: "A carousel with motion and swipe built using Embla.",
    examples: [
      {
        name: "Default",
        demo: demo("Carousel", { state: carouselStart }, (h, { state }, set) => {
          const carousel = { state, onChange: (state: typeof carouselStart) => set({ state }) };
          return h.div.class("w-full max-w-[12rem] sm:max-w-xs").children(
            Carousel(h, carousel).attr("aria-label", "Numbers").children(
              CarouselContent(h, carousel).children(
                [1, 2, 3, 4, 5].map((number) =>
                  CarouselItem(h, carousel).children(
                    h.div.class("p-1").children(
                      Card(h).children(
                        CardContent(h, { class: "flex aspect-square items-center justify-center p-6" }).children(
                          h.span.class("text-4xl font-semibold").children(String(number)),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              CarouselPrevious(h, carousel),
              CarouselNext(h, carousel),
            ),
            h.p.class("py-2 text-center text-sm text-muted-foreground").children(`Slide ${state.index + 1} of ${state.count || 5}`),
          );
        }),
      },
      {
        name: "Vertical",
        demo: demo("CarouselVertical", { state: carouselStart }, (h, { state }, set) => {
          const carousel = {
            state,
            onChange: (state: typeof carouselStart) => set({ state }),
            orientation: "vertical" as const,
            align: "start" as const,
          };
          return Carousel(h, carousel, { class: "my-12 w-full max-w-xs" }).attr("aria-label", "Numbers").children(
            CarouselContent(h, carousel, { class: "-mt-1 h-[200px]" }).children(
              [1, 2, 3, 4, 5].map((number) =>
                CarouselItem(h, carousel, { class: "basis-1/2 pt-1" }).children(
                  h.div.class("p-1").children(
                    Card(h, { size: "sm" }).children(
                      CardContent(h, { class: "flex items-center justify-center p-4" }).children(
                        h.span.class("text-3xl font-semibold").children(String(number)),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            CarouselPrevious(h, carousel),
            CarouselNext(h, carousel),
          );
        }),
      },
    ],
  },
  chart: {
    title: "Chart",
    description: "Beautiful charts. shadcn's container, tooltip and legend around marks drawn with d3.",
    examples: [
      chart("Bar", "Bar Chart", { ...cartesian, type: "bar", legend: true, indicator: "dashed" }),
      chart("Area", "Area Chart, stacked", { ...cartesian, type: "area", stacked: true, gradient: true, legend: true }),
      chart("Line", "Line Chart", { ...cartesian, type: "line", dots: true, valueAxis: true, indicator: "line" }),
      chart("Stacked", "Bar Chart, stacked", { ...cartesian, type: "bar", stacked: true, legend: true }),
      chart("Horizontal", "Bar Chart, horizontal", { ...cartesian, series: ["desktop"], type: "bar", horizontal: true }),
      chart("Pie", "Pie Chart, donut with text", { ...round, type: "pie", donut: true, center: { value: "925", label: "Visitors" } }),
      chart("Radar", "Radar Chart", { ...cartesian, class: "mx-auto aspect-square max-h-[280px]", type: "radar", legend: true }),
      chart("Radial", "Radial Chart", { ...round, type: "radial" }),
    ],
  },
  "code-block": {
    title: "Code Block",
    description: "Displays code with a title, line numbers and a copy button.",
    examples: [
      {
        name: "Default",
        demo: demo("CodeBlock", {}, (h) =>
          CodeBlock(h, { class: "w-full max-w-xl" }).children(
            CodeBlockHeader(h).children(
              CodeBlockTitle(h).children(Icon(h, FileText), "Hello.ts"),
              CodeBlockActions(h).children(CodeBlockCopyButton(h, { props: { value: sample } })),
            ),
            CodeBlockContent(h, { lineNumbers: true }).children(
              HighlightedCode(h, { props: { code: sample, language: "ts", highlighted: [7] } }),
            ),
          ),
        ),
      },
      {
        name: "Diff",
        demo: demo("CodeBlockDiff", {}, (h) =>
          CodeBlock(h, { class: "w-full max-w-xl", size: "sm" }).children(
            CodeBlockContent(h).children(
              HighlightedCode(h, {
                props: {
                  language: "ts",
                  code: 'const theme = "light";\nconst theme = "dark";\n\nexport { theme };',
                  removed: [1],
                  added: [2],
                },
              }),
            ),
          ),
        ),
      },
    ],
  },
  direction: {
    title: "Direction",
    description: "Sets the text direction of a part of the app, which the components in it follow.",
    examples: [
      {
        name: "Right to left",
        demo: demo("Direction", { volume: 30 }, (h, { volume }, set) =>
          DirectionProvider(h, {
            props: { direction: "rtl" },
            view: ({ direction }) =>
              h.div.attr("dir", direction).class("flex w-full max-w-sm flex-col gap-4").children(
                InputGroup(h).children(
                  InputGroupInput(h, { placeholder: "بحث..." }).attr("aria-label", "بحث"),
                  InputGroupAddon(h).children(Icon(h, Search)),
                ),
                Slider(h, {
                  props: { value: volume },
                  onEmit: { Moved: ({ value }) => set({ volume: Number(value) }), Committed: () => undefined },
                  view: (slider) => SliderRoot(h, slider, { labels: ["مستوى الصوت"] }),
                }),
                Button(h, { variant: "outline", class: "w-fit" }).children("التالي", Icon(h, ChevronRight, { class: "rtl:rotate-180" })),
              ),
          }),
        ),
      },
    ],
  },
  marker: {
    title: "Marker",
    description: "Marks a point in a conversation: a day, a tool call, a note.",
    examples: [
      {
        name: "Default",
        demo: demo("Marker", {}, (h) =>
          h.div.class("flex w-full max-w-md flex-col gap-6").children(
            Marker(h).children(MarkerIcon(h).children(Icon(h, GitBranch)), MarkerContent(h).children("Switched to the release branch")),
            Marker(h, { variant: "separator" }).children(MarkerContent(h).children("Today")),
            Marker(h, { variant: "border" }).children(MarkerIcon(h).children(Icon(h, Check)), MarkerContent(h).children("Ran 24 tests")),
          ),
        ),
      },
    ],
  },
  message: {
    title: "Message",
    description: "Lays out one message of a conversation with its avatar, header and footer.",
    examples: [
      {
        name: "Default",
        demo: demo("Message", {}, (h) =>
          MessageGroup(h, { class: "w-full max-w-md" }).children(
            Message(h).children(
              MessageAvatar(h).children(avatar(h, "AI")),
              MessageContent(h).children(
                MessageHeader(h).children("Assistant"),
                Bubble(h, { variant: "secondary" }).children(BubbleContent(h).children("I found two failing tests. Shall I fix them?")),
                MessageFooter(h).children("10:24 AM"),
              ),
            ),
            Message(h, { align: "end" }).children(
              MessageAvatar(h).children(avatar(h, "ME")),
              MessageContent(h).children(
                Bubble(h, { align: "end" }).children(BubbleContent(h).children("Yes, please.")),
                MessageFooter(h).children("Delivered"),
              ),
            ),
          ),
        ),
      },
    ],
  },
  "message-scroller": {
    title: "Message Scroller",
    description: "Keeps a conversation where the reader is, brings a new turn to the top, and offers a way back to the end.",
    examples: [
      {
        name: "Default",
        demo: demo("MessageScroller", { messages: chat, draft: "", state: { start: false, end: false } }, (h, model, set) => {
          const scroller = { state: model.state, autoScroll: true, onChange: (state: typeof model.state) => set({ state }) };
          const send = set({
            draft: "",
            messages: [
              ...model.messages,
              { mine: true, text: model.draft.trim() || "And now?" },
              { mine: false, text: replies[(model.messages.length / 2) % replies.length] ?? replies[0]! },
            ],
          });
          return h.div.class("flex h-[420px] w-full max-w-md flex-col overflow-hidden rounded-lg border").children(
            h.div.class("min-h-0 flex-1").children(
              MessageScroller(h, scroller).children(
                MessageScrollerViewport(h).children(
                  MessageScrollerContent(h, { class: "p-4" }).children(
                    model.messages.map(({ mine, text }, index) =>
                      MessageScrollerItem(h, { messageId: String(index), scrollAnchor: mine }).key(String(index)).children(
                        Message(h, { align: mine ? "end" : "start" }).children(
                          MessageContent(h).children(
                            Bubble(h, { variant: mine ? "default" : "ghost", align: mine ? "end" : "start" }).children(BubbleContent(h).children(text)),
                          ),
                        ),
                      ),
                    ),
                    MessageScrollerSpacer(h),
                  ),
                ),
                MessageScrollerButton(h, scroller, { t }),
              ),
            ),
            h.form.class("border-t p-3").on("submit", send).children(
              InputGroup(h).children(
                InputGroupInput(h, { value: model.draft, placeholder: "Send a message", onUpdate: (draft) => set({ draft }) }).attr("aria-label", "Message"),
                InputGroupAddon(h).children(Icon(h, Paperclip)),
                InputGroupAddon(h, { align: "inline-end" }).children(
                  InputGroupButton(h, { type: "submit", size: "icon-xs", variant: "default" }).attr("aria-label", "Send").children(Icon(h, SendHorizontal)),
                ),
              ),
            ),
          );
        }),
      },
    ],
  },
  questionnaire: {
    title: "Questionnaire",
    description: "Asks one question at a time, with choices, a free answer and validation.",
    examples: [
      {
        name: "Default",
        demo: demo("Questionnaire", { answers: "" }, (h, { answers }, set) =>
          h.div.class("w-full max-w-md").children(
            Questionnaire(h, {
              props: { questions: [...questions] },
              onEmit: {
                Submitted: ({ answers }) =>
                  set({
                    answers: Object.values(answers)
                      .flatMap(({ custom, values }) => (custom === "" ? values : [...values, custom]))
                      .join(", "),
                  }),
              },
            }),
            h.p.attr("role", "status").class("mt-4 text-sm text-muted-foreground").children(answers !== "" && `Submitted: ${answers}`),
          ),
        ),
      },
    ],
  },
  resizable: {
    title: "Resizable",
    description: "Accessible resizable panel groups and layouts with keyboard support.",
    examples: [
      {
        name: "Default",
        demo: demo("Resizable", { outer: [50, 50] as ReadonlyArray<number>, inner: [25, 75] as ReadonlyArray<number> }, (h, model, set) => {
          const outer = { sizes: model.outer, onResize: (outer: ReadonlyArray<number>) => set({ outer }) };
          const inner = { sizes: model.inner, onResize: (inner: ReadonlyArray<number>) => set({ inner }), orientation: "vertical" as const };
          const label = (text: string) =>
            h.div.class("flex h-full items-center justify-center p-6").children(h.span.class("font-semibold").children(text));
          return ResizablePanelGroup(h, outer, { class: "h-[200px] max-w-md rounded-lg border" }).children(
            ResizablePanel(h, outer, { index: 0 }).children(label("One")),
            ResizableHandle(h, outer, { index: 0, withHandle: true }),
            ResizablePanel(h, outer, { index: 1 }).children(
              ResizablePanelGroup(h, inner).children(
                ResizablePanel(h, inner, { index: 0 }).children(label("Two")),
                ResizableHandle(h, inner, { index: 0, withHandle: true }),
                ResizablePanel(h, inner, { index: 1 }).children(label("Three")),
              ),
            ),
          );
        }),
      },
    ],
  },
  sidebar: {
    title: "Sidebar",
    description: "A composable, themeable and customizable sidebar component.",
    examples: [
      {
        name: "Collapses to icons (Ctrl+B)",
        flush: true,
        demo: demo("Sidebar", { state: sidebarStart, active: "Playground" }, (h, { active, state }, set) => {
          const sidebar = { state, onChange: (state: typeof sidebarStart) => set({ state }) };
          // The transform keeps shadcn's fixed panel inside the frame.
          return SidebarProvider(h, sidebar, { class: "relative h-[420px] min-h-0 w-full transform-gpu overflow-hidden rounded-[inherit]" }).children(
            Sidebar(h, sidebar, { collapsible: "icon", class: "h-full", t }).children(
              SidebarHeader(h).children(
                SidebarMenu(h).children(
                  SidebarMenuItem(h).children(
                    SidebarMenuTooltipButton(h, sidebar, {
                      tooltip: "Acme Inc",
                      size: "lg",
                      children: [
                        h.div.class("flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground").children(Icon(h, House, { class: "size-4" })),
                        h.div.class("grid flex-1 text-left text-sm leading-tight").children(
                          h.span.class("truncate font-medium").children("Acme Inc"),
                          h.span.class("truncate text-xs").children("Enterprise"),
                        ),
                      ],
                    }),
                  ),
                ),
              ),
              SidebarContent(h).children(
                SidebarGroup(h).children(
                  SidebarGroupLabel(h).children("Platform"),
                  SidebarGroupContent(h).children(
                    SidebarMenu(h).children(
                      nav.map(({ badge, icon, items, title }) =>
                        SidebarMenuItem(h).children(
                          SidebarMenuTooltipButton(h, sidebar, {
                            tooltip: title,
                            isActive: active === title,
                            element: h.button.attr("type", "button").on("click", set({ active: title })),
                            children: [Icon(h, icon), h.span(title)],
                            after: badge !== undefined && SidebarMenuBadge(h).children(badge),
                          }),
                          items.length > 0 &&
                            SidebarMenuSub(h).children(
                              items.map((item) =>
                                SidebarMenuSubItem(h).children(
                                  SidebarMenuSubButton(h, { element: h.a.attr("href", "/ui/sidebar") }).children(h.span(item)),
                                ),
                              ),
                            ),
                        ),
                      ),
                    ),
                  ),
                ),
                SidebarGroup(h, { class: "group-data-[collapsible=icon]:hidden" }).children(
                  SidebarGroupLabel(h).children("Loading"),
                  SidebarMenu(h).children(
                    ["72%", "55%"].map((width) => SidebarMenuItem(h).children(SidebarMenuSkeleton(h, { showIcon: true, width }))),
                  ),
                ),
              ),
              SidebarFooter(h, { class: "text-xs text-muted-foreground group-data-[collapsible=icon]:hidden" }).children("v1.0.0"),
              SidebarRail(h, sidebar),
            ),
            SidebarInset(h).children(
              h.header.class("flex h-12 items-center gap-2 border-b px-4").children(
                SidebarTrigger(h, sidebar, { class: "-ml-1", t }),
                h.span.class("text-sm font-medium").children(active),
              ),
              h.div.class("grid flex-1 auto-rows-min gap-4 p-4 md:grid-cols-2").children(
                h.div.class("aspect-video rounded-xl bg-muted/50"),
                h.div.class("aspect-video rounded-xl bg-muted/50"),
              ),
            ),
          );
        }),
      },
    ],
  },
  sonner: {
    title: "Sonner",
    description: "An opinionated toast component, with Sonner's own styles on the kit's toasts.",
    examples: [
      { name: "Default", demo: toaster("SonnerDemo", (h) => Sonner(h, { children: ToastButtons(h, {}), position: "top-center" })) },
    ],
  },
  toast: {
    title: "Toast",
    description: "A succinct message that is displayed temporarily. Swipe it away, or hover to open the stack.",
    examples: [{ name: "Default", demo: toaster("ToastDemo", (h) => Toaster(h, { children: ToastButtons(h, {}) })) }],
  },
  trace: {
    title: "Trace",
    description: "Shows what an agent did, step by step.",
    examples: [
      {
        name: "Default",
        demo: demo("Trace", { open: true }, (h, { open }, set) =>
          Trace(h, { class: "max-w-md" }).children(
            TraceCollapsible(h, {
              props: { open },
              onEmit: { Toggled: ({ open }) => set({ open }), Settled: () => undefined },
              view: (collapsible) =>
                TraceCollapsibleRoot(h, collapsible).children(
                  TraceCollapsibleTrigger(h, collapsible).children(
                    TraceLine(h).children(
                      TraceIcon(h).children(Icon(h, Brain)),
                      TraceTitle(h).children("Thought"),
                      TraceDescription(h).children("4s"),
                    ),
                  ),
                  TraceCollapsibleContent(h, collapsible)?.children(
                    "The failing test expects the old label. The component changed last week, so the test is what needs an update.",
                  ),
                ),
            }),
            h.div.children(
              TraceLine(h).children(TraceIcon(h).children(Icon(h, Search)), TraceTitle(h).children("Searched for “Take one”"), TraceDescription(h).children("3 files")),
            ),
            h.div.children(
              TraceLine(h, { status: "error" }).children(TraceIcon(h).children(Icon(h, X)), TraceTitle(h).children("Test run failed")),
            ),
            h.div.children(
              TraceLine(h, { status: "running" }).children(TraceIcon(h).children(Spinner(h)), TraceTitle(h, { class: "shimmer" }).children("Editing CounterPage.test.ts")),
            ),
          ),
        ),
      },
    ],
  },
} satisfies Record<string, Entry>;

function avatar<M>(h: Html.H<M>, initials: string) {
  return Avatar(h, {
    key: initials,
    props: {},
    view: (parts) => AvatarRoot(h, parts).children(AvatarFallback(h, parts)?.children(initials)),
  });
}
