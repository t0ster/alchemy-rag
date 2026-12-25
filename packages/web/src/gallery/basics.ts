import {
  AlignCenter, AlignLeft, AlignRight, ArrowRight, ArrowUp, BadgeCheck, Bold, Bookmark, CircleAlert, CircleCheck,
  ExternalLink, FolderOpen, GitBranch, Italic, Plus, Search, ShieldAlert, Terminal, Underline,
} from "lucide";
import { Icon } from "../lib/ui.ts";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "../components/ui/alert.ts";
import { AspectRatio } from "../components/ui/aspect-ratio.ts";
import {
  Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, AvatarRoot,
} from "../components/ui/avatar.ts";
import { Badge } from "../components/ui/badge.ts";
import {
  Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "../components/ui/breadcrumb.ts";
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "../components/ui/button-group.ts";
import { Button, ButtonLink } from "../components/ui/button.ts";
import {
  Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "../components/ui/card.ts";
import {
  Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle,
} from "../components/ui/empty.ts";
import { Input } from "../components/ui/input.ts";
import {
  Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle,
} from "../components/ui/item.ts";
import { Kbd, KbdGroup } from "../components/ui/kbd.ts";
import { Label } from "../components/ui/label.ts";
import {
  Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from "../components/ui/pagination.ts";
import { Progress, ProgressLabel, ProgressRoot, ProgressValue } from "../components/ui/progress.ts";
import { ScrollArea, ScrollAreaRoot } from "../components/ui/scroll-area.ts";
import { Separator } from "../components/ui/separator.ts";
import { Skeleton } from "../components/ui/skeleton.ts";
import { Spinner } from "../components/ui/spinner.ts";
import {
  Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow,
} from "../components/ui/table.ts";
import { ToggleGroup, ToggleGroupItem, ToggleGroupRoot } from "../components/ui/toggle-group.ts";
import { Toggle } from "../components/ui/toggle.ts";
import { demo, type Entry } from "./demo.ts";
import { portrait } from "./pictures.ts";

const invoices = [
  ["INV001", "Paid", "Credit Card", 250],
  ["INV002", "Pending", "PayPal", 150],
  ["INV003", "Unpaid", "Bank Transfer", 350],
  ["INV004", "Paid", "Credit Card", 450],
  ["INV005", "Paid", "PayPal", 550],
] as const;

export const basics = {
  alert: {
    title: "Alert",
    description: "Displays a callout for user attention.",
    examples: [
      {
        name: "Default",
        demo: demo("Alert", {}, (h) =>
          h.div.class("grid w-full max-w-md items-start gap-4").children(
            Alert(h).children(
              Icon(h, CircleCheck),
              AlertTitle(h).children("Payment successful"),
              AlertDescription(h).children("Your payment of $29.99 has been processed. A receipt is on its way to your email."),
            ),
            Alert(h).children(
              Icon(h, Terminal),
              AlertTitle(h).children("Dark mode is now available"),
              AlertDescription(h).children("Enable it under your profile settings to get started."),
              AlertAction(h).children(Button(h, { size: "xs" }).children("Enable")),
            ),
          ),
        ),
      },
      {
        name: "Destructive",
        demo: demo("AlertDestructive", {}, (h) =>
          Alert(h, { variant: "destructive", class: "max-w-md" }).children(
            Icon(h, CircleAlert),
            AlertTitle(h).children("Payment failed"),
            AlertDescription(h).children("Your payment could not be processed. Please check your payment method and try again."),
          ),
        ),
      },
    ],
  },
  "aspect-ratio": {
    title: "Aspect Ratio",
    description: "Displays content within a desired ratio.",
    examples: [
      {
        name: "Default",
        demo: demo("AspectRatio", {}, (h) =>
          h.div.class("w-full max-w-sm").children(
            AspectRatio(h, { ratio: 16 / 9, class: "rounded-lg bg-muted" }).children(
              h.img
                .attrs({ src: portrait("photo", 210), alt: "Photo" })
                .class("absolute inset-0 h-full w-full rounded-lg object-cover"),
            ),
          ),
        ),
      },
    ],
  },
  avatar: {
    title: "Avatar",
    description: "An image element with a fallback for representing the user.",
    examples: [
      {
        name: "Default",
        demo: demo("Avatar", {}, (h) => {
          const people = [["CN", 250], ["LR", 20], ["ER", 150]] as const;
          return h.div.class("flex flex-row flex-wrap items-center gap-6 md:gap-12").children(
            Avatar(h, {
              key: "one",
              props: { src: portrait("CN", 250) },
              view: (avatar) =>
                AvatarRoot(h, avatar).children(
                  AvatarImage(h, avatar, { alt: "@shadcn" }),
                  AvatarFallback(h, avatar)?.children("CN"),
                ),
            }),
            Avatar(h, {
              key: "two",
              props: {},
              view: (avatar) =>
                AvatarRoot(h, avatar).children(AvatarFallback(h, avatar)?.children("ER"), AvatarBadge(h, { class: "bg-green-600 dark:bg-green-800" })),
            }),
            AvatarGroup(h).children(
              people.map(([name, hue]) =>
                Avatar(h, {
                  key: name,
                  props: { src: portrait(name, hue) },
                  view: (avatar) =>
                    AvatarRoot(h, avatar).children(
                      AvatarImage(h, avatar, { alt: name }),
                      AvatarFallback(h, avatar)?.children(name),
                    ),
                }),
              ),
              AvatarGroupCount(h).children("+3"),
            ),
          );
        }),
      },
      {
        name: "Sizes",
        demo: demo("AvatarSizes", {}, (h) =>
          h.div.class("flex items-center gap-3").children(
            (["sm", "default", "lg"] as const).map((size) =>
              Avatar(h, {
                key: size,
                props: {},
                view: (avatar) => AvatarRoot(h, avatar, { size }).children(AvatarFallback(h, avatar)?.children("CN")),
              }),
            ),
          ),
        ),
      },
    ],
  },
  badge: {
    title: "Badge",
    description: "Displays a badge or a component that looks like a badge.",
    examples: [
      {
        name: "Variants",
        demo: demo("Badge", {}, (h) =>
          h.div.class("flex flex-col items-center gap-2").children(
            h.div.class("flex w-full flex-wrap justify-center gap-2").children(
              (["default", "secondary", "destructive", "outline", "ghost"] as const).map((variant) =>
                Badge(h, { variant }).children(variant[0]!.toUpperCase() + variant.slice(1)),
              ),
            ),
            h.div.class("flex w-full flex-wrap justify-center gap-2").children(
              Badge(h, { variant: "secondary", class: "bg-blue-500 text-white dark:bg-blue-600" }).children(
                Icon(h, BadgeCheck).attr("data-icon", "inline-start"),
                "Verified",
              ),
              Badge(h, { variant: "secondary" }).children(Spinner(h).attr("data-icon", "inline-start"), "Syncing"),
              Badge(h, { class: "h-5 min-w-5 rounded-full px-1 font-mono tabular-nums" }).children("8"),
              Badge(h, { variant: "outline", element: h.a.attr("href", "/ui/badge") }).children(
                "Link",
                Icon(h, ArrowRight).attr("data-icon", "inline-end"),
              ),
            ),
          ),
        ),
      },
    ],
  },
  breadcrumb: {
    title: "Breadcrumb",
    description: "Displays the path to the current resource using a hierarchy of links.",
    examples: [
      {
        name: "Default",
        demo: demo("Breadcrumb", {}, (h) =>
          Breadcrumb(h).children(
            BreadcrumbList(h).children(
              BreadcrumbItem(h).children(BreadcrumbLink(h).attr("href", "/").children("Home")),
              BreadcrumbSeparator(h),
              BreadcrumbItem(h).children(BreadcrumbEllipsis(h)),
              BreadcrumbSeparator(h),
              BreadcrumbItem(h).children(BreadcrumbLink(h).attr("href", "/ui").children("Components")),
              BreadcrumbSeparator(h),
              BreadcrumbItem(h).children(BreadcrumbPage(h).children("Breadcrumb")),
            ),
          ),
        ),
      },
    ],
  },
  button: {
    title: "Button",
    description: "Displays a button or a component that looks like a button.",
    examples: [
      {
        name: "Variants",
        demo: demo("Button", { presses: 0 }, (h, { presses }, set) =>
          h.div.class("flex flex-wrap items-center justify-center gap-2").children(
            Button(h, { onPress: set({ presses: presses + 1 }) }).children(presses === 0 ? "Button" : `Pressed ${presses}`),
            (["outline", "secondary", "ghost", "destructive", "link"] as const).map((variant) =>
              Button(h, { variant }).children(variant[0]!.toUpperCase() + variant.slice(1)),
            ),
            Button(h, { variant: "outline", size: "icon" }).attr("aria-label", "Submit").children(Icon(h, ArrowUp)),
          ),
        ),
      },
      {
        name: "Sizes",
        demo: demo("ButtonSizes", {}, (h) =>
          h.div.class("flex flex-wrap items-center justify-center gap-2").children(
            (["xs", "sm", "default", "lg"] as const).map((size) => Button(h, { size, variant: "outline" }).children(size)),
            (["icon-xs", "icon-sm", "icon", "icon-lg"] as const).map((size) =>
              Button(h, { size, variant: "outline" }).attr("aria-label", size).children(Icon(h, Plus)),
            ),
          ),
        ),
      },
      {
        name: "With icon, loading, disabled and as a link",
        demo: demo("ButtonStates", {}, (h) =>
          h.div.class("flex flex-wrap items-center justify-center gap-2").children(
            Button(h, { variant: "outline" }).children(Icon(h, GitBranch).attr("data-icon", "inline-start"), "New Branch"),
            Button(h, { disabled: true }).children(Spinner(h).attr("data-icon", "inline-start"), "Submitting"),
            Button(h, { disabled: true, variant: "secondary" }).children("Disabled"),
            ButtonLink(h, { variant: "outline" }).attr("href", "/ui").children("Link", Icon(h, ExternalLink).attr("data-icon", "inline-end")),
          ),
        ),
      },
    ],
  },
  "button-group": {
    title: "Button Group",
    description: "A container that groups related buttons together with consistent styling.",
    examples: [
      {
        name: "Default",
        demo: demo("ButtonGroup", {}, (h) =>
          h.div.class("flex flex-col items-center gap-4").children(
            ButtonGroup(h).children(
              ["Archive", "Report", "Snooze"].map((label) => Button(h, { variant: "outline" }).children(label)),
            ),
            ButtonGroup(h).children(
              ButtonGroupText(h).children("https://"),
              Input(h, { placeholder: "example.com" }).attr("aria-label", "Address"),
              Button(h, { variant: "outline", size: "icon" }).attr("aria-label", "Search").children(Icon(h, Search)),
            ),
            ButtonGroup(h).children(
              Button(h, { variant: "secondary" }).children("Copy"),
              ButtonGroupSeparator(h),
              Button(h, { variant: "secondary" }).children("Paste"),
            ),
          ),
        ),
      },
      {
        name: "Vertical",
        demo: demo("ButtonGroupVertical", {}, (h) =>
          ButtonGroup(h, { orientation: "vertical" }).children(
            Button(h, { variant: "outline", size: "icon" }).attr("aria-label", "Bold").children(Icon(h, Bold)),
            Button(h, { variant: "outline", size: "icon" }).attr("aria-label", "Italic").children(Icon(h, Italic)),
          ),
        ),
      },
    ],
  },
  card: {
    title: "Card",
    description: "Displays a card with header, content, and footer.",
    examples: [
      {
        name: "Default",
        demo: demo("Card", { email: "", password: "" }, (h, model, set) =>
          Card(h, { class: "w-full max-w-sm" }).children(
            CardHeader(h).children(
              CardTitle(h).children("Login to your account"),
              CardDescription(h).children("Enter your email below to login to your account"),
              CardAction(h).children(Button(h, { variant: "link" }).children("Sign Up")),
            ),
            CardContent(h).children(
              h.div.class("flex flex-col gap-6").children(
                h.div.class("grid gap-2").children(
                  Label(h).attr("for", "card-email").children("Email"),
                  Input(h, {
                    type: "email",
                    placeholder: "m@example.com",
                    value: model.email,
                    onUpdate: (email) => set({ email }),
                  }).attr("id", "card-email"),
                ),
                h.div.class("grid gap-2").children(
                  Label(h).attr("for", "card-password").children("Password"),
                  Input(h, {
                    type: "password",
                    value: model.password,
                    onUpdate: (password) => set({ password }),
                  }).attr("id", "card-password"),
                ),
              ),
            ),
            CardFooter(h, { class: "flex-col gap-2" }).children(
              Button(h, { class: "w-full" }).children("Login"),
              Button(h, { variant: "outline", class: "w-full" }).children("Login with Google"),
            ),
          ),
        ),
      },
      {
        name: "Small",
        demo: demo("CardSmall", {}, (h) =>
          Card(h, { size: "sm", class: "mx-auto w-full max-w-sm" }).children(
            CardHeader(h).children(
              CardTitle(h).children("Small Card"),
              CardDescription(h).children("This card uses the small size variant."),
            ),
            CardContent(h).children(h.p("The card component supports a size prop for a more compact look.")),
            CardFooter(h).children(Button(h, { variant: "outline", size: "sm", class: "w-full" }).children("Action")),
          ),
        ),
      },
    ],
  },
  empty: {
    title: "Empty",
    description: "Use the Empty component to display an empty state.",
    examples: [
      {
        name: "Default",
        demo: demo("Empty", {}, (h) =>
          Empty(h).children(
            EmptyHeader(h).children(
              EmptyMedia(h, { variant: "icon" }).children(Icon(h, FolderOpen)),
              EmptyTitle(h).children("No Projects Yet"),
              EmptyDescription(h).children("You haven't created any projects yet. Get started by creating your first project."),
            ),
            EmptyContent(h, { class: "flex-row justify-center gap-2" }).children(
              Button(h).children("Create Project"),
              Button(h, { variant: "outline" }).children("Import Project"),
            ),
          ),
        ),
      },
    ],
  },
  item: {
    title: "Item",
    description: "A versatile component for displaying content with media, title, description, and actions.",
    examples: [
      {
        name: "Default",
        demo: demo("Item", {}, (h) =>
          h.div.class("flex w-full max-w-md flex-col gap-6").children(
            Item(h, { variant: "outline" }).children(
              ItemContent(h).children(
                ItemTitle(h).children("Basic Item"),
                ItemDescription(h).children("A simple item with title and description."),
              ),
              ItemActions(h).children(Button(h, { variant: "outline", size: "sm" }).children("Action")),
            ),
            Item(h, { variant: "muted", size: "sm" }).children(
              ItemMedia(h, { variant: "icon" }).children(Icon(h, ShieldAlert)),
              ItemContent(h).children(ItemTitle(h).children("New login detected from an unknown device.")),
              ItemActions(h).children(Button(h, { variant: "outline", size: "sm" }).children("Review")),
            ),
          ),
        ),
      },
      {
        name: "Group",
        demo: demo("ItemGroup", {}, (h) =>
          ItemGroup(h, { class: "max-w-sm" }).children(
            [["CN", "shadcn", 250], ["ML", "maxleiter", 20], ["EV", "evilrabbit", 150]].flatMap(([initials, name, hue], index) => [
              index > 0 && ItemSeparator(h),
              Item(h).attr("role", "listitem").children(
                ItemMedia(h, { variant: "image" }).children(
                  h.img.attrs({ src: portrait(String(initials), Number(hue)), alt: String(name) }),
                ),
                ItemContent(h).children(ItemTitle(h).children(String(name)), ItemDescription(h).children(`${name}@vercel.com`)),
                ItemActions(h).children(
                  Button(h, { variant: "ghost", size: "icon", class: "rounded-full" }).attr("aria-label", `Add ${name}`).children(Icon(h, Plus)),
                ),
              ),
            ]),
          ),
        ),
      },
    ],
  },
  kbd: {
    title: "Kbd",
    description: "Used to display textual user input from keyboard.",
    examples: [
      {
        name: "Default",
        demo: demo("Kbd", {}, (h) =>
          h.div.class("flex flex-col items-center gap-4").children(
            KbdGroup(h).children(["⌘", "⇧", "⌥", "⌃"].map((key) => Kbd(h).children(key))),
            KbdGroup(h).children(Kbd(h).children("Ctrl"), h.span("+"), Kbd(h).children("B")),
            Button(h, { variant: "outline" }).children("Accept", Kbd(h).attr("data-icon", "inline-end").children("⏎")),
          ),
        ),
      },
    ],
  },
  label: {
    title: "Label",
    description: "Renders an accessible label associated with controls.",
    examples: [
      {
        name: "Default",
        demo: demo("Label", { name: "" }, (h, { name }, set) =>
          h.div.class("grid w-full max-w-xs gap-2").children(
            Label(h).attr("for", "label-name").children("Your name"),
            Input(h, { value: name, placeholder: "Evil Rabbit", onUpdate: (name) => set({ name }) }).attr("id", "label-name"),
          ),
        ),
      },
    ],
  },
  pagination: {
    title: "Pagination",
    description: "Pagination with page navigation, next and previous links.",
    examples: [
      {
        name: "Default",
        demo: demo("Pagination", { page: 2 }, (h, { page }, set) => {
          const go = (to: number) => ({
            message: set({ page: Math.max(1, Math.min(3, to)) }),
          });
          const link = <E extends { on: (...args: any) => any }>(element: E, to: number): E =>
            element.on("click", go(to).message, { preventDefault: true });
          return Pagination(h).children(
            PaginationContent(h).children(
              PaginationItem(h).children(link(PaginationPrevious(h).attr("href", "#"), page - 1)),
              [1, 2, 3].map((to) =>
                PaginationItem(h).children(
                  link(PaginationLink(h, { isActive: to === page }).attr("href", "#"), to).children(String(to)),
                ),
              ),
              PaginationItem(h).children(PaginationEllipsis(h)),
              PaginationItem(h).children(link(PaginationNext(h).attr("href", "#"), page + 1)),
            ),
          );
        }),
      },
    ],
  },
  progress: {
    title: "Progress",
    description: "Displays an indicator showing the completion progress of a task.",
    examples: [
      {
        name: "Default",
        demo: demo("Progress", { value: 66 }, (h, { value }, set) =>
          h.div.class("flex w-full max-w-sm flex-col gap-6").children(
            Progress(h, {
              props: { value },
              view: (progress) =>
                ProgressRoot(h, progress).children(
                  ProgressLabel(h, progress).children("Upload progress"),
                  ProgressValue(h, progress),
                ),
            }),
            h.div.class("flex justify-center gap-2").children(
              Button(h, { variant: "outline", size: "sm", onPress: set({ value: Math.max(0, value - 11) }) }).children("Less"),
              Button(h, { variant: "outline", size: "sm", onPress: set({ value: Math.min(100, value + 11) }) }).children("More"),
            ),
          ),
        ),
      },
    ],
  },
  "scroll-area": {
    title: "Scroll Area",
    description: "Augments native scroll functionality for custom, cross-browser styling.",
    examples: [
      {
        name: "Vertical",
        demo: demo("ScrollArea", {}, (h) =>
          ScrollArea(h, {
            view: (scrollArea) =>
              ScrollAreaRoot(h, scrollArea, { class: "h-72 w-48 rounded-md border", label: "Tags" }).children(
                h.div.class("p-4").children(
                  h.h4.class("mb-4 text-sm leading-none font-medium").children("Tags"),
                  Array.from({ length: 50 }, (_, index) =>
                    h.div.class("contents").children(
                      h.div.class("text-sm").children(`v1.2.0-beta.${50 - index}`),
                      Separator(h, { class: "my-2" }),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
      {
        name: "Horizontal",
        demo: demo("ScrollAreaHorizontal", {}, (h) =>
          ScrollArea(h, {
            view: (scrollArea) =>
              ScrollAreaRoot(h, scrollArea, {
                class: "w-full max-w-96 rounded-md border whitespace-nowrap",
                orientation: "horizontal",
                label: "Artworks",
              }).children(
                h.div.class("flex w-max space-x-4 p-4").children(
                  [["Ornella Binni", 200], ["Tom Byrom", 40], ["Vladimir Malyavko", 320], ["Ada Lovelace", 120]].map(([artist, hue]) =>
                    h.figure.class("shrink-0").children(
                      h.div.class("overflow-hidden rounded-md").children(
                        h.img
                          .attrs({ src: portrait("", Number(hue)), alt: `Photo by ${artist}`, width: "150", height: "200" })
                          .class("h-[200px] w-[150px] object-cover"),
                      ),
                      h.figcaption.class("pt-2 text-xs text-muted-foreground").children(
                        "Photo by ",
                        h.span.class("font-semibold text-foreground").children(String(artist)),
                      ),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  separator: {
    title: "Separator",
    description: "Visually or semantically separates content.",
    examples: [
      {
        name: "Default",
        demo: demo("Separator", {}, (h) =>
          h.div.class("max-w-sm").children(
            h.div.class("flex flex-col gap-1.5 text-sm").children(
              h.h4.class("leading-none font-medium").children("shadcn/ui"),
              h.p.class("text-muted-foreground").children("The Foundation for your Design System"),
            ),
            Separator(h, { class: "my-4" }),
            h.div.class("flex h-5 items-center gap-4 text-sm").children(
              h.div("Blog"),
              Separator(h, { orientation: "vertical" }),
              h.div("Docs"),
              Separator(h, { orientation: "vertical" }),
              h.div("Source"),
            ),
          ),
        ),
      },
    ],
  },
  skeleton: {
    title: "Skeleton",
    description: "Use to show a placeholder while content is loading.",
    examples: [
      {
        name: "Default",
        demo: demo("Skeleton", {}, (h) =>
          h.div.class("flex items-center gap-4").children(
            Skeleton(h, { class: "h-12 w-12 rounded-full" }),
            h.div.class("space-y-2").children(
              Skeleton(h, { class: "h-4 w-[250px] max-w-full" }),
              Skeleton(h, { class: "h-4 w-[200px] max-w-full" }),
            ),
          ),
        ),
      },
    ],
  },
  spinner: {
    title: "Spinner",
    description: "An indicator that can be used to show a loading state.",
    examples: [
      {
        name: "Default",
        demo: demo("Spinner", {}, (h) =>
          h.div.class("flex w-full max-w-xs flex-col gap-6").children(
            Item(h, { variant: "muted" }).children(
              ItemMedia(h).children(Spinner(h)),
              ItemContent(h).children(ItemTitle(h, { class: "line-clamp-1" }).children("Processing payment...")),
              ItemContent(h, { class: "flex-none justify-end" }).children(h.span.class("text-sm tabular-nums").children("$100.00")),
            ),
            h.div.class("flex items-center justify-center gap-6").children(
              ["size-3", "size-4", "size-6", "size-8"].map((size) => Spinner(h, { class: size })),
            ),
          ),
        ),
      },
    ],
  },
  table: {
    title: "Table",
    description: "A responsive table component.",
    examples: [
      {
        name: "Default",
        demo: demo("Table", {}, (h) =>
          Table(h).children(
            TableCaption(h).children("A list of your recent invoices."),
            TableHeader(h).children(
              TableRow(h).children(
                TableHead(h, { class: "w-[100px]" }).children("Invoice"),
                TableHead(h).children("Status"),
                TableHead(h).children("Method"),
                TableHead(h, { class: "text-right" }).children("Amount"),
              ),
            ),
            TableBody(h).children(
              invoices.map(([id, status, method, amount]) =>
                TableRow(h).key(id).children(
                  TableCell(h, { class: "font-medium" }).children(id),
                  TableCell(h).children(status),
                  TableCell(h).children(method),
                  TableCell(h, { class: "text-right" }).children(`$${amount}.00`),
                ),
              ),
            ),
            TableFooter(h).children(
              TableRow(h).children(
                TableCell(h).attr("colspan", "3").children("Total"),
                TableCell(h, { class: "text-right" }).children(`$${invoices.reduce((sum, row) => sum + row[3], 0)}.00`),
              ),
            ),
          ),
        ),
      },
    ],
  },
  toggle: {
    title: "Toggle",
    description: "A two-state button that can be either on or off.",
    examples: [
      {
        name: "Default",
        demo: demo("Toggle", { saved: false, bold: true }, (h, model, set) =>
          h.div.class("flex items-center gap-2").children(
            Toggle(h, {
              pressed: model.saved,
              variant: "outline",
              size: "sm",
              onToggle: (saved) => set({ saved }),
            })
              .attr("aria-label", "Toggle bookmark")
              .children(Icon(h, Bookmark, { class: "group-data-[state=on]/toggle:fill-foreground" }), "Bookmark"),
            Toggle(h, { pressed: model.bold, onToggle: (bold) => set({ bold }) }).attr("aria-label", "Toggle bold").children(Icon(h, Bold)),
            Toggle(h, { pressed: false, disabled: true }).attr("aria-label", "Toggle italic").children(Icon(h, Italic)),
          ),
        ),
      },
    ],
  },
  "toggle-group": {
    title: "Toggle Group",
    description: "A set of two-state buttons that can be toggled on or off.",
    examples: [
      {
        name: "Multiple",
        demo: demo("ToggleGroup", { value: ["bold"] as ReadonlyArray<string> }, (h, { value }, set) =>
          ToggleGroup(h, {
            props: { value, multiple: true, items: ["bold", "italic", "strikethrough"].map((value) => ({ value })) },
            onEmit: ({ value }) => set({ value }),
            view: (group) =>
              ToggleGroupRoot(h, group, { variant: "outline" }).attr("aria-label", "Text style").children(
                ([["bold", Bold], ["italic", Italic], ["strikethrough", Underline]] as const).map(([value, icon]) =>
                  ToggleGroupItem(h, group, { value, variant: "outline" }).attr("aria-label", `Toggle ${value}`).children(Icon(h, icon)),
                ),
              ),
          }),
        ),
      },
      {
        name: "Single, joined",
        demo: demo("ToggleGroupSingle", { value: ["left"] as ReadonlyArray<string> }, (h, { value }, set) =>
          ToggleGroup(h, {
            props: { value, items: ["left", "center", "right"].map((value) => ({ value })) },
            onEmit: ({ value }) => set({ value }),
            view: (group) =>
              ToggleGroupRoot(h, group, { variant: "outline", spacing: 0 }).attr("aria-label", "Alignment").children(
                ([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([value, icon]) =>
                  ToggleGroupItem(h, group, { value, variant: "outline", spacing: 0 }).attr("aria-label", `Align ${value}`).children(Icon(h, icon)),
                ),
              ),
          }),
        ),
      },
    ],
  },
} satisfies Record<string, Entry>;
