import {
  BookOpen, Bot, Calculator, Calendar as CalendarIcon, ChevronsUpDown, CircleHelp, CreditCard, Minus, Plus, Settings, Smile,
  Trash2, User,
} from "lucide";
import type { Html } from "effect/ui/html";
import { Icon, menuEvents, type Parts, popupEvents } from "../lib/ui.ts";
import {
  Accordion, AccordionContent, AccordionItem, AccordionItemRoot, AccordionRoot, AccordionTrigger,
} from "../components/ui/accordion.ts";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogMedia, AlertDialogTitle, AlertDialogTrigger,
} from "../components/ui/alert-dialog.ts";
import { Button } from "../components/ui/button.ts";
import {
  Collapsible, CollapsibleContent, CollapsibleRoot, CollapsibleTrigger,
} from "../components/ui/collapsible.ts";
import {
  Command, CommandDialogContent, CommandEmpty, commandEvents, CommandGroup, CommandInput, CommandItem, CommandList, commandProps,
  CommandRoot, CommandSeparator, CommandShortcut,
} from "../components/ui/command.ts";
import {
  ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, contextMenuProps, ContextMenuSeparator,
  ContextMenuShortcut, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger,
} from "../components/ui/context-menu.ts";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../components/ui/dialog.ts";
import {
  Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger,
} from "../components/ui/drawer.ts";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  dropdownMenuProps, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut,
  DropdownMenuSubContent, dropdownMenuSubProps, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "../components/ui/dropdown-menu.ts";
import { HoverCard, HoverCardContent, hoverCardProps, HoverCardTrigger } from "../components/ui/hover-card.ts";
import { Input } from "../components/ui/input.ts";
import { Label } from "../components/ui/label.ts";
import {
  Menubar, MenubarCheckboxItem, MenubarContent, MenubarItem, MenubarMenu, menubarMenuProps, MenubarRoot, MenubarSeparator,
  MenubarShortcut, MenubarTrigger,
} from "../components/ui/menubar.ts";
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuPositioner,
  navigationMenuProps, NavigationMenuRoot, NavigationMenuTrigger, navigationMenuTriggerStyle,
} from "../components/ui/navigation-menu.ts";
import {
  Popover, PopoverContent, PopoverDescription, PopoverHeader, popoverProps, PopoverTitle, PopoverTrigger,
} from "../components/ui/popover.ts";
import {
  Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "../components/ui/sheet.ts";
import { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger } from "../components/ui/tabs.ts";
import { Tooltip, TooltipContent, tooltipProps, TooltipTrigger } from "../components/ui/tooltip.ts";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "../components/ui/card.ts";
import { demo, type Entry } from "./demo.ts";

const questions = [
  ["shipping", "What are your shipping options?", "We offer standard (5-7 days), express (2-3 days), and overnight shipping. Free shipping on international orders."],
  ["returns", "What is your return policy?", "Returns accepted within 30 days. Items must be unused and in original packaging. Refunds processed within 5-7 business days."],
  ["support", "How can I contact customer support?", "Reach us via email, live chat, or phone. We respond within 24 hours during business days."],
] as const;

const commands = [
  { group: "Suggestions", value: "calendar", label: "Calendar", icon: CalendarIcon },
  { group: "Suggestions", value: "emoji", label: "Search Emoji", icon: Smile },
  { group: "Suggestions", value: "calculator", label: "Calculator", icon: Calculator },
  { group: "Settings", value: "profile", label: "Profile", icon: User, shortcut: "⌘P" },
  { group: "Settings", value: "billing", label: "Billing", icon: CreditCard, shortcut: "⌘B" },
  { group: "Settings", value: "settings", label: "Settings", icon: Settings, shortcut: "⌘S" },
];
const commandItems = commands.map(({ group, label, value }) => ({ group, label, value }));

const menubarMenus = [
  {
    name: "File",
    items: [
      { value: "new-tab", label: "New Tab", shortcut: "⌘T" },
      { value: "new-window", label: "New Window", shortcut: "⌘N" },
      { value: "private", label: "New Incognito Window", disabled: true },
      { value: "print", label: "Print...", shortcut: "⌘P" },
    ],
  },
  {
    name: "Edit",
    items: [
      { value: "undo", label: "Undo", shortcut: "⌘Z" },
      { value: "redo", label: "Redo", shortcut: "⇧⌘Z" },
      { value: "cut", label: "Cut" },
      { value: "copy", label: "Copy" },
      { value: "paste", label: "Paste" },
    ],
  },
];

const guides = [
  ["Introduction", "Re-usable components built with Tailwind CSS."],
  ["Installation", "How to install dependencies and structure your app."],
  ["Typography", "Styles for headings, paragraphs, lists...etc"],
] as const;

export const overlays = {
  accordion: {
    title: "Accordion",
    description: "A vertically stacked set of interactive headings that each reveal a section of content.",
    examples: [
      {
        name: "Default",
        demo: demo("Accordion", { open: ["shipping"] as ReadonlyArray<string> }, (h, { open }, set) =>
          Accordion(h, {
            props: { value: open },
            onEmit: { Toggled: ({ value }) => set({ open: value }) },
            view: (accordion) =>
              AccordionRoot(h, accordion, { class: "max-w-lg" }).children(
                questions.map(([value, question, answer], index) =>
                  AccordionItem(h, {
                    key: value,
                    props: { value, index },
                    view: (item) =>
                      AccordionItemRoot(h, item).children(
                        AccordionTrigger(h, item).children(question),
                        AccordionContent(h, item)?.children(answer),
                      ),
                  }),
                ),
              ),
          }),
        ),
      },
    ],
  },
  "alert-dialog": {
    title: "Alert Dialog",
    description: "A modal dialog that interrupts the user with important content and expects a response.",
    examples: (["default", "sm"] as const).map((size) => ({
      name: size === "default" ? "Default" : "Small, with media",
      demo: demo(`AlertDialog${size}`, { open: false }, (h, { open }, set) =>
        AlertDialog(h, {
          props: { open },
          onEmit: popupEvents((open) => set({ open })),
          view: (dialog) =>
            h.div(
              AlertDialogTrigger(h, dialog, Button(h, { variant: "outline" })).children(size === "default" ? "Show Dialog" : "Delete Chat"),
              AlertDialogContent(h, dialog, { size })?.children(
                AlertDialogHeader(h).children(
                  size === "sm" &&
                    AlertDialogMedia(h, { class: "bg-destructive/10 text-destructive dark:bg-destructive/20" }).children(Icon(h, Trash2)),
                  AlertDialogTitle(h, dialog).children(size === "default" ? "Are you absolutely sure?" : "Delete chat?"),
                  AlertDialogDescription(h, dialog).children(
                    size === "default"
                      ? "This action cannot be undone. This will permanently delete your account from our servers."
                      : "This will permanently delete this chat conversation.",
                  ),
                ),
                AlertDialogFooter(h).children(
                  AlertDialogCancel(h, dialog).children("Cancel"),
                  AlertDialogAction(h, {
                    variant: size === "sm" ? "destructive" : "default",
                    onPress: set({ open: false }),
                  }).children(size === "sm" ? "Delete" : "Continue"),
                ),
              ),
            ),
        }),
      ),
    })),
  },
  collapsible: {
    title: "Collapsible",
    description: "An interactive component which expands/collapses a panel.",
    examples: [
      {
        name: "Default",
        demo: demo("Collapsible", { open: false }, (h, { open }, set) =>
          Collapsible(h, {
            props: { open },
            onEmit: { Toggled: ({ open }) => set({ open }), Settled: () => undefined },
            view: (collapsible) =>
              CollapsibleRoot(h, collapsible, { class: "flex w-[350px] max-w-full flex-col gap-2" }).children(
                h.div.class("flex items-center justify-between gap-4 px-4").children(
                  h.h4.class("text-sm font-semibold").children("Order #4189"),
                  CollapsibleTrigger(h, collapsible, Button(h, { variant: "ghost", size: "icon", class: "size-8" })).children(
                    Icon(h, ChevronsUpDown),
                    h.span.class("sr-only").children("Toggle details"),
                  ),
                ),
                h.div.class("flex items-center justify-between rounded-md border px-4 py-2 text-sm").children(
                  h.span.class("text-muted-foreground").children("Status"),
                  h.span.class("font-medium").children("Shipped"),
                ),
                CollapsibleContent(h, collapsible, { class: "flex flex-col gap-2" })?.children(
                  [["Shipping address", "100 Market St, San Francisco"], ["Items", "2x Studio Headphones"]].map(([name, value]) =>
                    h.div.class("rounded-md border px-4 py-2 text-sm").children(
                      h.p.class("font-medium").children(name),
                      h.p.class("text-muted-foreground").children(value),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  command: {
    title: "Command",
    description: "Command menu for search and quick actions.",
    examples: [
      {
        name: "Default",
        demo: demo("Command", { search: "" }, (h, { search }, set) =>
          Command(h, {
            props: { ...commandProps, autoHighlight: true, value: search, items: commandItems },
            onEmit: commandEvents((search) => set({ search })),
            view: (command) =>
              CommandRoot(h, { class: "max-w-sm rounded-lg border" }).children(...commandBody(h, command)),
          }),
        ),
      },
      {
        name: "Dialog",
        demo: demo("CommandDialog", { open: false, search: "" }, (h, { open, search }, set) =>
          Dialog(h, {
            props: { open },
            onEmit: popupEvents((open) => set({ open, search: "" })),
            view: (dialog) =>
              h.div(
                DialogTrigger(h, dialog, Button(h, { variant: "outline" })).children("Open Menu"),
                CommandDialogContent(h, dialog)?.children(
                  Command(h, {
                    props: { ...commandProps, value: search, items: commandItems },
                    onEmit: commandEvents((search) => set({ search }), () => set({ open: false, search: "" })),
                    view: (command) => CommandRoot(h).children(...commandBody(h, command)),
                  }),
                ),
              ),
          }),
        ),
      },
    ],
  },
  "context-menu": {
    title: "Context Menu",
    description: "Displays a menu of actions triggered by a right click.",
    examples: [
      {
        name: "Default",
        demo: demo("ContextMenu", { open: false, more: false, bookmarks: true, urls: false }, (h, model, set) =>
          ContextMenu(h, {
            props: {
              ...contextMenuProps,
              open: model.open,
              items: [
                { value: "back", label: "Back" },
                { value: "forward", label: "Forward", disabled: true },
                { value: "reload", label: "Reload" },
                { value: "more", label: "More Tools" },
                { value: "bookmarks", label: "Show Bookmarks", checked: model.bookmarks },
                { value: "urls", label: "Show Full URLs", checked: model.urls },
                { value: "delete", label: "Delete" },
              ],
            },
            onEmit: menuEvents(
              (open) => set({ open }),
              ({ checked, value }) =>
                value === "bookmarks" || value === "urls" ? set({ [value]: checked === true }) : set({}),
            ),
            view: (menu) =>
              h.div.class("contents").children(
                ContextMenuTrigger(h, menu, {
                  class: "flex h-[150px] w-[300px] max-w-full items-center justify-center rounded-md border border-dashed text-sm",
                }).children("Right click here"),
                ContextMenuContent(h, menu, { class: "w-48" }).children(
                  ContextMenuItem(h, menu, { value: "back" }).children("Back", ContextMenuShortcut(h).children("⌘[")),
                  ContextMenuItem(h, menu, { value: "forward" }).children("Forward", ContextMenuShortcut(h).children("⌘]")),
                  ContextMenuItem(h, menu, { value: "reload" }).children("Reload", ContextMenuShortcut(h).children("⌘R")),
                  ContextMenuSub(h, {
                    key: "more",
                    props: {
                      open: model.more,
                      parentItem: "more",
                      ...dropdownMenuSubProps,
                      items: [{ value: "save", label: "Save Page..." }, { value: "tools", label: "Developer Tools" }],
                    },
                    onEmit: menuEvents((more) => set({ more })),
                    view: (sub) =>
                      h.div(
                        ContextMenuSubTrigger(h, menu, sub, { value: "more" }).children("More Tools"),
                        ContextMenuSubContent(h, sub, { class: "w-44" }).children(
                          ContextMenuItem(h, sub, { value: "save" }).children("Save Page..."),
                          ContextMenuItem(h, sub, { value: "tools" }).children("Developer Tools"),
                        ),
                      ),
                  }),
                  ContextMenuSeparator(h, menu),
                  ContextMenuCheckboxItem(h, menu, { value: "bookmarks" }).children("Show Bookmarks"),
                  ContextMenuCheckboxItem(h, menu, { value: "urls" }).children("Show Full URLs"),
                  ContextMenuSeparator(h, menu),
                  ContextMenuItem(h, menu, { value: "delete", variant: "destructive" }).children("Delete"),
                ),
              ),
          }),
        ),
      },
    ],
  },
  dialog: {
    title: "Dialog",
    description: "A window overlaid on either the primary window or another dialog window, rendering the content underneath inert.",
    examples: [
      {
        name: "Default",
        demo: demo("Dialog", { open: false, name: "Pedro Duarte", username: "@peduarte" }, (h, model, set) =>
          Dialog(h, {
            props: { open: model.open },
            onEmit: popupEvents((open) => set({ open })),
            view: (dialog) =>
              h.div(
                DialogTrigger(h, dialog, Button(h, { variant: "outline" })).children("Open Dialog"),
                DialogContent(h, dialog, { class: "sm:max-w-sm" })?.children(
                  DialogHeader(h).children(
                    DialogTitle(h, dialog).children("Edit profile"),
                    DialogDescription(h, dialog).children("Make changes to your profile here. Click save when you're done."),
                  ),
                  h.div.class("grid gap-4").children(
                    h.div.class("grid gap-3").children(
                      Label(h).attr("for", "dialog-name").children("Name"),
                      Input(h, { value: model.name, onUpdate: (name) => set({ name }) }).attr("id", "dialog-name"),
                    ),
                    h.div.class("grid gap-3").children(
                      Label(h).attr("for", "dialog-username").children("Username"),
                      Input(h, { value: model.username, onUpdate: (username) => set({ username }) }).attr("id", "dialog-username"),
                    ),
                  ),
                  DialogFooter(h).children(
                    DialogClose(h, dialog, Button(h, { variant: "outline" })).children("Cancel"),
                    Button(h, { onPress: set({ open: false }) }).children("Save changes"),
                  ),
                ),
              ),
          }),
        ),
      },
      {
        name: "Scrollable content",
        demo: demo("DialogScroll", { open: false }, (h, { open }, set) =>
          Dialog(h, {
            props: { open },
            onEmit: popupEvents((open) => set({ open })),
            view: (dialog) =>
              h.div(
                DialogTrigger(h, dialog, Button(h, { variant: "outline" })).children("Scrollable Content"),
                DialogContent(h, dialog)?.children(
                  DialogHeader(h).children(
                    DialogTitle(h, dialog).children("Scrollable Content"),
                    DialogDescription(h, dialog).children("This is a dialog with scrollable content."),
                  ),
                  h.div.attr("tabindex", "0").class("-mx-4 no-scrollbar max-h-[50vh] overflow-y-auto px-4 outline-none").children(
                    Array.from({ length: 10 }, () =>
                      h.p.class("mb-4 leading-normal").children(
                        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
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
  drawer: {
    title: "Drawer",
    description: "A panel that slides from an edge of the screen and can be swiped away.",
    examples: [
      {
        name: "Default",
        demo: demo("Drawer", { open: false, goal: 350 }, (h, { goal, open }, set) =>
          Drawer(h, {
            props: { open },
            onEmit: { ...popupEvents((open) => set({ open })), Snapped: () => undefined },
            view: (drawer) =>
              h.div(
                DrawerTrigger(h, drawer, Button(h, { variant: "outline" })).children("Open Drawer"),
                DrawerContent(h, drawer, { showSwipeHandle: true })?.children(
                  h.div.class("mx-auto w-full max-w-sm").children(
                    DrawerHeader(h).children(
                      DrawerTitle(h, drawer).children("Move Goal"),
                      DrawerDescription(h, drawer).children("Set your daily activity goal."),
                    ),
                    h.div.class("flex items-center justify-center space-x-2 p-4 pb-0").children(
                      Button(h, { variant: "outline", size: "icon", class: "h-8 w-8 shrink-0 rounded-full", disabled: goal <= 200, onPress: set({ goal: goal - 10 }) })
                        .children(Icon(h, Minus), h.span.class("sr-only").children("Decrease")),
                      h.div.class("flex-1 text-center").children(
                        h.div.class("text-7xl font-bold tracking-tighter").children(String(goal)),
                        h.div.class("text-[0.70rem] text-muted-foreground uppercase").children("Calories/day"),
                      ),
                      Button(h, { variant: "outline", size: "icon", class: "h-8 w-8 shrink-0 rounded-full", disabled: goal >= 400, onPress: set({ goal: goal + 10 }) })
                        .children(Icon(h, Plus), h.span.class("sr-only").children("Increase")),
                    ),
                    DrawerFooter(h).children(
                      Button(h, { onPress: set({ open: false }) }).children("Submit"),
                      DrawerClose(h, drawer, Button(h, { variant: "outline" })).children("Cancel"),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
      ...(["right", "left", "up"] as const).map((direction) => ({
        name: `From the ${direction === "up" ? "top" : direction}`,
        demo: demo(`Drawer${direction}`, { open: false }, (h, { open }, set) =>
          Drawer(h, {
            props: { open, swipeDirection: direction },
            onEmit: { ...popupEvents((open) => set({ open })), Snapped: () => undefined },
            view: (drawer) =>
              h.div(
                DrawerTrigger(h, drawer, Button(h, { variant: "outline" })).children("Open"),
                DrawerContent(h, drawer, { swipeDirection: direction })?.children(
                  DrawerHeader(h).children(
                    DrawerTitle(h, drawer).children("Notifications"),
                    DrawerDescription(h, drawer).children("Swipe it back to the edge to close it."),
                  ),
                ),
              ),
          }),
        ),
      })),
    ],
  },
  "dropdown-menu": {
    title: "Dropdown Menu",
    description: "Displays a menu to the user, such as a set of actions or functions, triggered by a button.",
    examples: [
      {
        name: "Default",
        demo: demo("DropdownMenu", { open: false, invite: false }, (h, model, set) =>
          DropdownMenu(h, {
            props: {
              ...dropdownMenuProps,
              open: model.open,
              items: [
                { value: "profile", label: "Profile" },
                { value: "billing", label: "Billing" },
                { value: "settings", label: "Settings" },
                { value: "invite", label: "Invite users" },
                { value: "api", label: "API", disabled: true },
                { value: "logout", label: "Log out" },
              ],
            },
            onEmit: menuEvents((open) => set({ open })),
            view: (menu) =>
              h.div(
                DropdownMenuTrigger(h, menu, Button(h, { variant: "outline" })).children("Open"),
                DropdownMenuContent(h, menu, { class: "w-56" }).children(
                  DropdownMenuGroup(h, menu, { group: "account" }).children(
                    DropdownMenuLabel(h, menu, { group: "account" }).children("My Account"),
                    DropdownMenuItem(h, menu, { value: "profile" }).children("Profile", DropdownMenuShortcut(h).children("⇧⌘P")),
                    DropdownMenuItem(h, menu, { value: "billing" }).children("Billing", DropdownMenuShortcut(h).children("⌘B")),
                    DropdownMenuItem(h, menu, { value: "settings" }).children("Settings", DropdownMenuShortcut(h).children("⌘S")),
                  ),
                  DropdownMenuSeparator(h, menu),
                  DropdownMenu(h, {
                    key: "invite",
                    props: {
                      open: model.invite,
                      parentItem: "invite",
                      ...dropdownMenuSubProps,
                      items: [{ value: "email", label: "Email" }, { value: "message", label: "Message" }],
                    },
                    onEmit: menuEvents((invite) => set({ invite })),
                    view: (sub) =>
                      h.div(
                        DropdownMenuSubTrigger(h, menu, sub, { value: "invite" }).children("Invite users"),
                        DropdownMenuSubContent(h, sub).children(
                          DropdownMenuItem(h, sub, { value: "email" }).children("Email"),
                          DropdownMenuItem(h, sub, { value: "message" }).children("Message"),
                        ),
                      ),
                  }),
                  DropdownMenuItem(h, menu, { value: "api" }).children("API"),
                  DropdownMenuSeparator(h, menu),
                  DropdownMenuItem(h, menu, { value: "logout", variant: "destructive" }).children("Log out"),
                ),
              ),
          }),
        ),
      },
      {
        name: "Checkboxes and radio group",
        demo: demo("DropdownMenuChoices", { open: false, status: true, panel: false, position: "bottom" }, (h, model, set) =>
          DropdownMenu(h, {
            props: {
              ...dropdownMenuProps,
              open: model.open,
              items: [
                { value: "status", label: "Status Bar", checked: model.status },
                { value: "panel", label: "Panel", checked: model.panel },
                ...["top", "bottom", "right"].map((value) => ({ value, label: value, checked: model.position === value })),
              ],
            },
            onEmit: menuEvents(
              (open) => set({ open }),
              ({ checked, value }) =>
                value === "status" || value === "panel" ? set({ [value]: checked === true }) : set({ position: value }),
            ),
            view: (menu) =>
              h.div(
                DropdownMenuTrigger(h, menu, Button(h, { variant: "outline" })).children("View"),
                DropdownMenuContent(h, menu, { class: "w-44" }).children(
                  DropdownMenuGroup(h, menu, { group: "appearance" }).children(
                    DropdownMenuLabel(h, menu, { group: "appearance" }).children("Appearance"),
                    DropdownMenuCheckboxItem(h, menu, { value: "status" }).children("Status Bar"),
                    DropdownMenuCheckboxItem(h, menu, { value: "panel" }).children("Panel"),
                  ),
                  DropdownMenuSeparator(h, menu),
                  DropdownMenuRadioGroup(h, menu).children(
                    [["top", "Top"], ["bottom", "Bottom"], ["right", "Right"]].map(([value, label]) =>
                      DropdownMenuRadioItem(h, menu, { value: value! }).children(label),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  "hover-card": {
    title: "Hover Card",
    description: "For sighted users to preview content available behind a link.",
    examples: [
      {
        name: "Default",
        demo: demo("HoverCard", { open: false }, (h, { open }, set) =>
          HoverCard(h, {
            props: { ...hoverCardProps, open },
            onEmit: popupEvents((open) => set({ open })),
            view: (card) =>
              h.div(
                HoverCardTrigger(h, card, {
                  element: h.a.attr("href", "/ui/hover-card").class("text-sm font-medium underline underline-offset-4"),
                  delay: 100,
                  closeDelay: 100,
                }).children("@effect-ts"),
                HoverCardContent(h, card, { class: "flex w-64 flex-col gap-0.5" })?.children(
                  h.div.class("font-semibold").children("@effect-ts"),
                  h.div.children("A TypeScript library for building production-grade software."),
                  h.div.class("mt-1 text-xs text-muted-foreground").children("Joined December 2021"),
                ),
              ),
          }),
        ),
      },
    ],
  },
  menubar: {
    title: "Menubar",
    description: "A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands.",
    examples: [
      {
        name: "Default",
        demo: demo("Menubar", { open: null as string | null, bookmarks: false, urls: true }, (h, model, set) => {
          const events = (name: string) =>
            menuEvents(
              (open) => set(open ? { open: name } : model.open === name ? { open: null } : {}),
              ({ checked, value }) =>
                value === "bookmarks" || value === "urls" ? set({ [value]: checked === true }) : set({}),
            );
          return Menubar(h, {
            props: {},
            view: (menubar) =>
              MenubarRoot(h, menubar, { class: "w-72" }).children(
                menubarMenus.map(({ items, name }) =>
                  MenubarMenu(h, {
                    key: name,
                    props: { ...menubarMenuProps, open: model.open === name, items },
                    onEmit: events(name),
                    view: (menu) =>
                      h.div.class("contents").children(
                        MenubarTrigger(h, menu).children(name),
                        MenubarContent(h, menu).children(
                          items.flatMap((item, index) => [
                            index === 2 && MenubarSeparator(h, menu),
                            MenubarItem(h, menu, { value: item.value }).children(
                              item.label,
                              "shortcut" in item && item.shortcut !== undefined && MenubarShortcut(h).children(item.shortcut),
                            ),
                          ]),
                        ),
                      ),
                  }),
                ),
                MenubarMenu(h, {
                  key: "View",
                  props: {
                    ...menubarMenuProps,
                    open: model.open === "View",
                    items: [
                      { value: "bookmarks", label: "Bookmarks Bar", checked: model.bookmarks },
                      { value: "urls", label: "Full URLs", checked: model.urls },
                      { value: "reload", label: "Reload" },
                    ],
                  },
                  onEmit: events("View"),
                  view: (menu) =>
                    h.div.class("contents").children(
                      MenubarTrigger(h, menu).children("View"),
                      MenubarContent(h, menu, { class: "w-44" }).children(
                        MenubarCheckboxItem(h, menu, { value: "bookmarks" }).children("Bookmarks Bar"),
                        MenubarCheckboxItem(h, menu, { value: "urls" }).children("Full URLs"),
                        MenubarSeparator(h, menu),
                        MenubarItem(h, menu, { value: "reload", inset: true }).children("Reload", MenubarShortcut(h).children("⌘R")),
                      ),
                    ),
                }),
              ),
          });
        }),
      },
    ],
  },
  "navigation-menu": {
    title: "Navigation Menu",
    description: "A collection of links for navigating websites.",
    examples: [
      {
        name: "Default",
        demo: demo("NavigationMenu", { value: null as string | null }, (h, { value }, set) =>
          NavigationMenu(h, {
            props: { ...navigationMenuProps, value },
            onEmit: {
              RequestedOpen: ({ value }) => set({ value }),
              RequestedClose: () => set({ value: null }),
              Settled: () => undefined,
            },
            view: (menu) =>
              NavigationMenuRoot(h, menu).attr("aria-label", "Main").children(
                NavigationMenuList(h, menu).children(
                  NavigationMenuItem(h, menu).children(NavigationMenuTrigger(h, menu, { value: "start" }).children("Getting started")),
                  NavigationMenuItem(h, menu).children(NavigationMenuTrigger(h, menu, { value: "icons" }).children("With Icon")),
                  NavigationMenuItem(h, menu).children(
                    NavigationMenuLink(h, menu, { class: navigationMenuTriggerStyle(), element: h.a.attr("href", "/ui") }).children("Docs"),
                  ),
                ),
                NavigationMenuPositioner(h, menu)?.children(
                  menu.value === "start" &&
                    NavigationMenuContent(h, { value: "start" }).children(
                      h.ul.class("w-80 sm:w-96").children(
                        guides.map(([title, text]) =>
                          h.li.children(
                            NavigationMenuLink(h, menu, { element: h.a.attr("href", "/ui") }).children(
                              h.div.class("flex flex-col gap-1 text-sm").children(
                                h.div.class("leading-none font-medium").children(title),
                                h.div.class("line-clamp-2 text-muted-foreground").children(text),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  menu.value === "icons" &&
                    NavigationMenuContent(h, { value: "icons" }).children(
                      h.ul.class("grid w-[200px]").children(
                        ([["Models", Bot], ["Docs", BookOpen], ["Help", CircleHelp]] as const).map(([title, icon]) =>
                          h.li.children(
                            NavigationMenuLink(h, menu, { element: h.a.attr("href", "/ui"), class: "flex-row items-center gap-2" }).children(
                              Icon(h, icon),
                              title,
                            ),
                          ),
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
  popover: {
    title: "Popover",
    description: "Displays rich content in a portal, triggered by a button.",
    examples: [
      {
        name: "Default",
        demo: demo("Popover", { open: false, width: "100%", height: "25px" }, (h, model, set) =>
          Popover(h, {
            props: { ...popoverProps, align: "start", open: model.open },
            onEmit: popupEvents((open) => set({ open })),
            view: (popover) =>
              h.div(
                PopoverTrigger(h, popover, Button(h, { variant: "outline" })).children("Open Popover"),
                PopoverContent(h, popover)?.children(
                  PopoverHeader(h).children(
                    PopoverTitle(h, popover).children("Dimensions"),
                    PopoverDescription(h, popover).children("Set the dimensions for the layer."),
                  ),
                  (["width", "height"] as const).map((name) =>
                    h.div.class("grid grid-cols-3 items-center gap-4").children(
                      Label(h).attr("for", `popover-${name}`).children(name === "width" ? "Width" : "Height"),
                      Input(h, { value: model[name], class: "col-span-2 h-8", onUpdate: (value) => set({ [name]: value }) }).attr("id", `popover-${name}`),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  sheet: {
    title: "Sheet",
    description: "Extends the Dialog component to display content that complements the main content of the screen.",
    examples: [
      {
        name: "Sides",
        demo: demo("Sheet", { open: null as string | null, name: "Pedro Duarte" }, (h, model, set) =>
          h.div.class("flex flex-wrap justify-center gap-2").children(
            (["right", "left", "top", "bottom"] as const).map((side) =>
              Sheet(h, {
                key: side,
                props: { open: model.open === side },
                onEmit: popupEvents((open) => set({ open: open ? side : null })),
                view: (sheet) =>
                  h.div(
                    SheetTrigger(h, sheet, Button(h, { variant: "outline", class: "capitalize" })).children(side),
                    SheetContent(h, sheet, { side })?.children(
                      SheetHeader(h).children(
                        SheetTitle(h, sheet).children("Edit profile"),
                        SheetDescription(h, sheet).children("Make changes to your profile here. Click save when you're done."),
                      ),
                      h.div.class("grid flex-1 auto-rows-min gap-3 px-4").children(
                        Label(h).attr("for", "sheet-name").children("Name"),
                        Input(h, { value: model.name, onUpdate: (name) => set({ name }) }).attr("id", "sheet-name"),
                      ),
                      SheetFooter(h).children(
                        Button(h, { onPress: set({ open: null }) }).children("Save changes"),
                        SheetClose(h, sheet, Button(h, { variant: "outline" })).children("Close"),
                      ),
                    ),
                  ),
              }),
            ),
          ),
        ),
      },
    ],
  },
  tabs: {
    title: "Tabs",
    description: "A set of layered sections of content (known as tab panels) that are displayed one at a time.",
    examples: (["default", "line"] as const).map((variant) => ({
      name: variant === "default" ? "Default" : "Line",
      demo: demo(`Tabs${variant}`, { tab: "overview" }, (h, { tab }, set) => {
        const tabs = [
          ["overview", "Overview", "View your key metrics and recent project activity."],
          ["analytics", "Analytics", "Track performance and user engagement metrics."],
          ["reports", "Reports", "Generate and download your detailed reports."],
        ] as const;
        return Tabs(h, {
          props: { value: tab, tabs: tabs.map(([value]) => ({ value })) },
          onEmit: { Selected: ({ value }) => set({ tab: value }) },
          view: (parts) =>
            TabsRoot(h, parts, { class: "w-[400px] max-w-full" }).children(
              TabsList(h, parts, { variant }).children(
                tabs.map(([value, title]) => TabsTrigger(h, parts, { value }).children(title)),
              ),
              tabs.map(([value, title, text]) =>
                TabsContent(h, parts, { value })?.children(
                  Card(h).children(
                    CardHeader(h).children(CardTitle(h).children(title), CardDescription(h).children(text)),
                    CardContent(h, { class: "text-sm text-muted-foreground" }).children("You have 12 active projects and 3 pending tasks."),
                  ),
                ),
              ),
            ),
        });
      }),
    })),
  },
  tooltip: {
    title: "Tooltip",
    description: "A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.",
    examples: [
      {
        name: "Sides",
        demo: demo("Tooltip", { open: null as string | null }, (h, { open }, set) =>
          h.div.class("flex flex-wrap justify-center gap-2").children(
            (["left", "top", "bottom", "right"] as const).map((side) =>
              Tooltip(h, {
                key: side,
                props: { ...tooltipProps, side, open: open === side },
                onEmit: {
                  RequestedOpen: () => set({ open: side }),
                  RequestedClose: () => set(open === side ? { open: null } : {}),
                },
                view: (tooltip) =>
                  h.div(
                    TooltipTrigger(h, tooltip, Button(h, { variant: "outline", class: "w-fit capitalize" })).children(side),
                    TooltipContent(h, tooltip).children("Add to library"),
                  ),
              }),
            ),
          ),
        ),
      },
    ],
  },
} satisfies Record<string, Entry>;

function commandBody<M>(h: Html.H<M>, command: Parts<typeof Command>) {
  return [
    CommandInput(h, command, { placeholder: "Type a command or search..." }),
    CommandList(h, command).children(
      CommandEmpty(h, command).children(command.items.length === 0 && "No results found."),
      ["Suggestions", "Settings"].flatMap((group, index) => {
        const shown = command.items.filter((item) => item.group === group);
        return shown.length === 0
          ? []
          : [
              index > 0 && command.items.some((item) => item.group === "Suggestions") && CommandSeparator(h, command),
              CommandGroup(h, command, { group }).children(
                shown.map((item) => {
                  const entry = commands.find(({ value }) => value === item.value);
                  return CommandItem(h, command, { value: item.value }).children(
                    entry && Icon(h, entry.icon),
                    h.span(item.label),
                    entry?.shortcut !== undefined && CommandShortcut(h).children(entry.shortcut),
                  );
                }),
              ),
            ];
      }),
    ),
  ];
}
