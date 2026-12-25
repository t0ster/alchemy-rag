import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { SortableList } from "effect/ui/kit";
import {
  ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleCheck, Columns3, EllipsisVertical, GripVertical,
  Loader, Plus, TrendingUp,
} from "lucide";
import { Icon, menuEvents, popupEvents } from "../ui/lib/ui.ts";
import { Badge } from "../ui/badge.ts";
import { Button } from "../ui/button.ts";
import { Chart } from "../ui/chart.ts";
import { Checkbox, CheckboxRoot } from "../ui/checkbox.ts";
import {
  Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger,
} from "../ui/drawer.ts";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, dropdownMenuProps, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu.ts";
import { Input } from "../ui/input.ts";
import { Label } from "../ui/label.ts";
import { Separator } from "../ui/separator.ts";
import { Skeleton } from "../ui/skeleton.ts";
import { ToastProvider } from "../ui/sonner.ts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table.ts";
import { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger } from "../ui/tabs.ts";
import { SelectMenu } from "./select-menu.ts";
import { visitorsConfig } from "./visitors-chart.ts";

export const DocumentRow = Schema.Struct({
  id: Schema.Number,
  header: Schema.String,
  type: Schema.String,
  status: Schema.String,
  target: Schema.String,
  limit: Schema.String,
  reviewer: Schema.String,
});
export type DocumentRow = typeof DocumentRow.Type;

const unassigned = "Assign reviewer";
const pageSizes = ["10", "20", "30", "40", "50"];
const columns = [
  { id: "type", title: "Section Type" },
  { id: "status", title: "Status" },
  { id: "target", title: "Target", right: true },
  { id: "limit", title: "Limit", right: true },
  { id: "reviewer", title: "Reviewer" },
] as const;
const views = [
  { value: "outline", label: "Outline" },
  { value: "past-performance", label: "Past Performance", badge: "3" },
  { value: "key-personnel", label: "Key Personnel", badge: "2" },
  { value: "focus-documents", label: "Focus Documents" },
];

const TableMessage = UiSchema.TaggedEnum({
  Reordered: { from: Schema.Number, to: Schema.Number },
  Selected: { ids: Schema.Array(Schema.Number), selected: Schema.Boolean },
  ToggledColumn: { column: Schema.String },
  ChangedPage: { page: Schema.Number },
  ChangedPageSize: { size: Schema.Number },
  SelectedView: { view: Schema.String },
  /** One menu or select is open at a time. */
  OpenedPopup: { popup: Schema.NullOr(Schema.String) },
  AssignedReviewer: { id: Schema.Number, reviewer: Schema.String },
  SubmittedCell: { header: Schema.String },
  SavedCell: { toast: Schema.String },
});

/** Stands for the request that saves a cell. */
const SaveCell = Command.make("SaveCell", { args: { toast: Schema.String } }, ({ toast }) =>
  Effect.as(Effect.sleep("1 second"), TableMessage.SavedCell({ toast })),
);

/**
 * Documents to reorder, select, edit and page through. It keeps its own copy of
 * `rows`, and posts toasts to the `Toaster` around it.
 */
export const DataTable = Html.component({
  name: "DataTable",
  props: Schema.Struct({
    /** `undefined` until they have loaded. */
    rows: Schema.UndefinedOr(Schema.Array(DocumentRow)),
    isMobile: Schema.Boolean,
  }),
  model: Schema.Struct({
    /** The rows' ids in the reader's order, once they have moved one. */
    order: Schema.NullOr(Schema.Array(Schema.Number)),
    selected: Schema.Array(Schema.Number),
    hidden: Schema.Array(Schema.String),
    reviewers: Schema.Record(Schema.String, Schema.String),
    page: Schema.Number,
    size: Schema.Number,
    view: Schema.String,
    popup: Schema.NullOr(Schema.String),
    saves: Schema.Number,
  }),
  message: TableMessage,
}).make({
  init: () => ({ order: null, selected: [], hidden: [], reviewers: {}, page: 0, size: 10, view: "outline", popup: null, saves: 0 }),
  update: {
    Reordered: ($, { from, to }) => {
      const order = [...($.model.order ?? $.props.rows?.map(({ id }) => id) ?? [])];
      order.splice(to, 0, ...order.splice(from, 1));
      return $.evolve({ order });
    },
    Selected: ($, { ids, selected }) => {
      const others = $.model.selected.filter((id) => !ids.includes(id));
      return $.evolve({ selected: selected ? [...others, ...ids] : others });
    },
    ToggledColumn: ($, { column }) => {
      const { hidden } = $.model;
      return $.evolve({ hidden: hidden.includes(column) ? hidden.filter((one) => one !== column) : [...hidden, column] });
    },
    ChangedPage: ($, { page }) => $.evolve({ page }),
    // The first row on the page stays on it.
    ChangedPageSize: ($, { size }) => $.evolve({ size, page: Math.floor(($.model.page * $.model.size) / size) }),
    SelectedView: ($, { view }) => $.evolve({ view }),
    OpenedPopup: ($, { popup }) => $.evolve({ popup }),
    AssignedReviewer: ($, { id, reviewer }) => $.evolve({ reviewers: { ...$.model.reviewers, [id]: reviewer } }),
    SubmittedCell: ($, { header }) => {
      const toast = `save-${$.model.saves}`;
      return $.evolve({ saves: $.model.saves + 1 })
        .send(ToastProvider, { _tag: "RequestedAdd", toast: { id: toast, title: `Saving ${header}`, type: "loading" } })
        .run(SaveCell.make({ toast }));
    },
    SavedCell: ($, { toast }) =>
      $.evolve({}).send(ToastProvider, { _tag: "RequestedUpdate", id: toast, title: "Done", type: "success" }),
  },
  view: (h, model) => {
    const { isMobile } = h.props;
    const loading = h.props.rows === undefined;
    const byId = new Map((h.props.rows ?? []).map((row) => [row.id, row]));
    const rows = model.order?.flatMap((id) => byId.get(id) ?? []) ?? h.props.rows ?? [];
    const pages = Math.max(1, Math.ceil(rows.length / model.size));
    const page = Math.min(model.page, pages - 1);
    const start = page * model.size;
    const shown = rows.slice(start, start + model.size);
    const ids = shown.map(({ id }) => id);
    const checked = ids.filter((id) => model.selected.includes(id));
    const visible = columns.filter(({ id }) => !model.hidden.includes(id));

    const popup = (id: string) => ({
      open: model.popup === id,
      onOpen: (open: boolean) => TableMessage.OpenedPopup({ popup: open ? id : null }),
    });

    const checkbox = (key: string, label: string, ids: ReadonlyArray<number>, checked: boolean, indeterminate = false) =>
      h.div.class("flex items-center justify-center").children(
        Checkbox(h, {
          key,
          props: { checked, indeterminate, disabled: ids.length === 0 },
          onEmit: { Toggled: ({ checked }) => TableMessage.Selected({ ids, selected: checked }) },
          view: (parts) => CheckboxRoot(h, parts, { element: h.button.attr("aria-label", label) }),
        }),
      );

    const numberCell = (row: DocumentRow, column: "target" | "limit") =>
      h.form.on("submit", TableMessage.SubmittedCell({ header: row.header })).children(
        Label(h, { class: "sr-only" }).attr("for", `${row.id}-${column}`).children(column === "target" ? "Target" : "Limit"),
        Input(h, {
          class: "h-8 w-16 border-transparent bg-transparent text-right shadow-none hover:bg-input/30 focus-visible:border focus-visible:bg-background dark:bg-transparent dark:hover:bg-input/30 dark:focus-visible:bg-input/30",
          element: h.input.attrs({ id: `${row.id}-${column}`, value: row[column] }),
        }),
      );

    const cell = (row: DocumentRow, column: (typeof columns)[number]["id"]) => {
      switch (column) {
        case "type":
          return h.div.class("w-32").children(Badge(h, { variant: "outline", class: "px-1.5 text-muted-foreground" }).children(row.type));
        case "status":
          return Badge(h, { variant: "outline", class: "px-1.5 text-muted-foreground" }).children(
            row.status === "Done"
              ? Icon(h, CircleCheck, { class: "fill-green-500 stroke-background dark:fill-green-400" })
              : Icon(h, Loader),
            row.status,
          );
        case "target":
        case "limit":
          return numberCell(row, column);
        case "reviewer": {
          if (row.reviewer !== unassigned) return row.reviewer;
          return SelectMenu(h, {
            id: `${row.id}-reviewer`,
            label: `Reviewer of ${row.header}`,
            class: "w-38 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate",
            size: "sm",
            align: "end",
            placeholder: unassigned,
            options: ["Eddie Lake", "Jamik Tashpulatov"],
            value: model.reviewers[row.id] ?? null,
            onPick: (reviewer) => TableMessage.AssignedReviewer({ id: row.id, reviewer }),
            ...popup(`reviewer-${row.id}`),
          });
        }
      }
    };

    const actions = (row: DocumentRow) => {
      const { onOpen, open } = popup(`actions-${row.id}`);
      const items = ["Edit", "Make a copy", "Favorite", "Delete"];
      return DropdownMenu(h, {
        key: `actions-${row.id}`,
        props: { ...dropdownMenuProps, align: "end", open, items: items.map((value) => ({ value, label: value })) },
        onEmit: menuEvents(onOpen),
        view: (menu) =>
          h.div.class("contents").children(
            DropdownMenuTrigger(h, menu, Button(h, { variant: "ghost", size: "icon", class: "flex size-8 text-muted-foreground data-open:bg-muted" })).children(
              Icon(h, EllipsisVertical),
              h.span.class("sr-only").children("Open menu"),
            ),
            DropdownMenuContent(h, menu, { class: "w-32" }).children(
              items.slice(0, 3).map((value) => DropdownMenuItem(h, menu, { value }).children(value)),
              DropdownMenuSeparator(h, menu),
              DropdownMenuItem(h, menu, { value: "Delete", variant: "destructive" }).children("Delete"),
            ),
          ),
      });
    };

    const table = SortableList(h, {
      props: { items: ids.map(String), disabled: loading },
      onEmit: ({ from, to }) => TableMessage.Reordered({ from: start + from, to: start + to }),
      view: (sortable) =>
        h.div.class("overflow-hidden rounded-lg border").children(
          Table(h).children(
            TableHeader(h, { class: "sticky top-0 z-10 bg-muted" }).children(
              TableRow(h).children(
                TableHead(h).children(h.span.class("sr-only").children("Order")),
                TableHead(h).children(
                  checkbox("all", "Select all", ids, ids.length > 0 && checked.length === ids.length, checked.length > 0 && checked.length < ids.length),
                ),
                TableHead(h).children("Header"),
                visible.map((column) =>
                  TableHead(h).key(column.id).children("right" in column ? h.div.class("w-full text-right").children(column.title) : column.title),
                ),
                TableHead(h).children(h.span.class("sr-only").children("Actions")),
              ),
            ),
            sortable.list(TableBody(h, { class: "**:data-[slot=table-cell]:first:w-8" })).children(
              loading
                ? Array.from({ length: model.size }, () =>
                    TableRow(h).children(
                      TableCell(h, { class: "h-12" }),
                      TableCell(h).children(Skeleton(h, { class: "mx-auto size-4" })),
                      TableCell(h).children(Skeleton(h, { class: "h-4 w-40" })),
                      visible.map(({ id }) => TableCell(h).key(id).children(Skeleton(h, { class: "h-4 w-20" }))),
                      TableCell(h),
                    ),
                  )
                : shown.length === 0
                  ? TableRow(h).children(
                      TableCell(h, { class: "h-24 text-center" }).attr("colspan", String(visible.length + 4)).children("No results."),
                    )
                  : shown.map((row) =>
                      sortable
                        .item({
                          element: TableRow(h, {
                            // The line shows where the row lands.
                            class: "relative z-0 data-dragging:z-10 data-dragging:translate-y-(--sortable-drag-y) data-dragging:bg-background data-dragging:opacity-80 data-moving:bg-muted data-[drop-position=after]:shadow-[inset_0_-2px_var(--color-primary)] data-[drop-position=before]:shadow-[inset_0_2px_var(--color-primary)]",
                          }).attr("data-state", model.selected.includes(row.id) ? "selected" : undefined),
                          id: String(row.id),
                        })
                        .children(
                          TableCell(h).children(
                            sortable
                              .handle({
                                element: Button(h, { variant: "ghost", size: "icon", class: "size-7 cursor-grab text-muted-foreground hover:bg-transparent" }),
                                id: String(row.id),
                              })
                              .children(
                                Icon(h, GripVertical, { class: "size-3 text-muted-foreground" }),
                                h.span.class("sr-only").children(`Reorder ${row.header}`),
                              ),
                          ),
                          TableCell(h).children(
                            checkbox(`row-${row.id}`, `Select ${row.header}`, [row.id], model.selected.includes(row.id)),
                          ),
                          TableCell(h).children(DocumentDrawer(h, { key: String(row.id), props: { row, isMobile } })),
                          visible.map(({ id }) => TableCell(h).key(id).children(cell(row, id))),
                          TableCell(h).children(actions(row)),
                        ),
                    ),
            ),
          ),
          sortable.status(h.div.class("sr-only")).children(
            sortable.announcement === undefined
              ? ""
              : `${byId.get(Number(sortable.announcement.id))?.header ?? "Row"}: ${spoken[sortable.announcement._tag]}, position ${sortable.announcement.position} of ${sortable.announcement.count}.`,
          ),
        ),
    });

    const pageButton = (label: string, icon: typeof ChevronLeft, to: number, disabled: boolean, className: string) =>
      Button(h, { variant: "outline", size: "icon", class: className, disabled, onPress: TableMessage.ChangedPage({ page: to }) }).children(
        h.span.class("sr-only").children(label),
        Icon(h, icon),
      );
    const last = page >= pages - 1;

    const footer = h.div.class("flex items-center justify-between px-4").children(
      h.div.class("hidden flex-1 text-sm text-muted-foreground lg:flex").children(
        `${model.selected.filter((id) => byId.has(id)).length} of ${rows.length} row(s) selected.`,
      ),
      h.div.class("flex w-full items-center gap-8 lg:w-fit").children(
        h.div.class("hidden items-center gap-2 lg:flex").children(
          Label(h, { class: "text-sm font-medium" }).attr("for", "rows-per-page").children("Rows per page"),
          SelectMenu(h, {
            id: "rows-per-page",
            class: "w-20",
            size: "sm",
            side: "top",
            options: pageSizes,
            value: String(model.size),
            onPick: (size) => TableMessage.ChangedPageSize({ size: Number(size) }),
            ...popup("size"),
          }),
        ),
        h.div.class("flex w-fit items-center justify-center text-sm font-medium").children(`Page ${page + 1} of ${pages}`),
        h.div.class("ml-auto flex items-center gap-2 lg:ml-0").children(
          pageButton("Go to first page", ChevronsLeft, 0, page === 0, "hidden lg:flex"),
          pageButton("Go to previous page", ChevronLeft, page - 1, page === 0, ""),
          pageButton("Go to next page", ChevronRight, page + 1, last, ""),
          pageButton("Go to last page", ChevronsRight, pages - 1, last, "hidden lg:flex"),
        ),
      ),
    );

    const columnsMenu = popup("columns");
    return Tabs(h, {
      props: { value: model.view, tabs: views.map(({ value }) => ({ value })) },
      onEmit: { Selected: ({ value }) => TableMessage.SelectedView({ view: value }) },
      view: (tabs) =>
        TabsRoot(h, tabs, { class: "w-full flex-col justify-start gap-6" }).children(
          h.div.class("flex items-center justify-between px-4 lg:px-6").children(
            Label(h, { class: "sr-only" }).attr("for", "view-selector").children("View"),
            SelectMenu(h, {
              id: "view-selector",
              class: "flex w-fit @4xl/main:hidden",
              size: "sm",
              options: views,
              value: model.view,
              onPick: (view) => TableMessage.SelectedView({ view }),
              ...popup("view"),
            }),
            TabsList(h, tabs, {
              class: "hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1 @4xl/main:flex",
            }).children(
              views.map(({ badge, label, value }) =>
                TabsTrigger(h, tabs, { value }).children(label, badge !== undefined && Badge(h, { variant: "secondary" }).children(badge)),
              ),
            ),
            h.div.class("flex items-center gap-2").children(
              DropdownMenu(h, {
                key: "columns",
                props: {
                  ...dropdownMenuProps,
                  align: "end",
                  open: columnsMenu.open,
                  items: columns.map(({ id }) => ({ value: id, label: id, checked: !model.hidden.includes(id) })),
                },
                onEmit: menuEvents<typeof TableMessage.Type>(columnsMenu.onOpen, ({ value }) => TableMessage.ToggledColumn({ column: value })),
                view: (menu) =>
                  h.div.class("contents").children(
                    DropdownMenuTrigger(h, menu, Button(h, { variant: "outline", size: "sm" })).children(
                      Icon(h, Columns3).attr("data-icon", "inline-start"),
                      "Columns",
                      Icon(h, ChevronDown).attr("data-icon", "inline-end"),
                    ),
                    DropdownMenuContent(h, menu, { class: "w-32" }).children(
                      columns.map(({ id }) => DropdownMenuCheckboxItem(h, menu, { value: id, class: "capitalize" }).children(id)),
                    ),
                  ),
              }),
              Button(h, { variant: "outline", size: "sm" }).children(
                Icon(h, Plus),
                h.span.class("hidden lg:inline").children("Add Section"),
                h.span.class("sr-only lg:hidden").children("Add Section"),
              ),
            ),
          ),
          TabsContent(h, tabs, { value: "outline", class: "relative flex flex-col gap-4 overflow-auto px-4 lg:px-6" })?.children(table, footer),
          views.slice(1).map(({ value }) =>
            TabsContent(h, tabs, { value, class: "flex flex-col px-4 lg:px-6" })?.children(
              h.div.class("aspect-video w-full flex-1 rounded-lg border border-dashed"),
            ),
          ),
        ),
    });
  },
});

const spoken = {
  PickedUp: "picked up. Use the arrow keys to move it, Enter to drop it and Escape to cancel",
  Moved: "moved",
  Dropped: "dropped",
  Cancelled: "put back",
};

const months = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 },
];

const DrawerMessage = UiSchema.TaggedEnum({
  Opened: { open: Schema.Boolean },
  OpenedSelect: { select: Schema.NullOr(Schema.String) },
  Picked: { field: Schema.String, value: Schema.String },
});

/** A document's name, which opens its details. */
const DocumentDrawer = Html.component({
  name: "DocumentDrawer",
  props: Schema.Struct({ row: DocumentRow, isMobile: Schema.Boolean }),
  model: Schema.Struct({
    open: Schema.Boolean,
    select: Schema.NullOr(Schema.String),
    picked: Schema.Record(Schema.String, Schema.String),
  }),
  message: DrawerMessage,
}).make({
  init: () => ({ open: false, select: null, picked: {} }),
  update: {
    Opened: ($, { open }) => $.evolve({ open }),
    OpenedSelect: ($, { select }) => $.evolve({ select }),
    Picked: ($, { field, value }) => $.evolve({ picked: { ...$.model.picked, [field]: value } }),
  },
  view: (h, model) => {
    const { isMobile, row } = h.props;
    const swipeDirection = isMobile ? "down" : "right";
    const text = (field: "header" | "target" | "limit", label: string) =>
      h.div.class("flex flex-col gap-3").children(
        Label(h).attr("for", field).children(label),
        Input(h, { element: h.input.attrs({ id: field, value: row[field] }) }),
      );
    const select = (field: "type" | "status" | "reviewer", label: string, options: ReadonlyArray<string>) => {
      const value = model.picked[field] ?? row[field];
      return h.div.class("flex flex-col gap-3").children(
        Label(h).attr("for", field).children(label),
        SelectMenu(h, {
          id: field,
          class: "w-full",
          // The sample data has values that shadcn's lists leave out.
          options: options.includes(row[field]) ? options : [row[field], ...options],
          value,
          onPick: (value) => DrawerMessage.Picked({ field, value }),
          open: model.select === field,
          onOpen: (open) => DrawerMessage.OpenedSelect({ select: open ? field : null }),
        }),
      );
    };
    return Drawer(h, {
      props: { open: model.open, swipeDirection },
      onEmit: { ...popupEvents((open) => DrawerMessage.Opened({ open })), Snapped: () => undefined },
      view: (drawer) =>
        h.div.class("contents").children(
          DrawerTrigger(h, drawer, Button(h, { variant: "link", class: "w-fit px-0 text-left text-foreground" })).children(row.header),
          DrawerContent(h, drawer, {
            swipeDirection,
            // The drawer is drawn inside the table, whose cells don't wrap.
            class: "whitespace-normal",
          })?.children(
            DrawerHeader(h, { class: "gap-1" }).children(
              DrawerTitle(h, drawer).children(row.header),
              DrawerDescription(h, drawer).children("Showing total visitors for the last 6 months"),
            ),
            h.div.class("flex flex-col gap-4 overflow-y-auto p-4 text-sm").children(
              !isMobile &&
                h.div.class("contents").children(
                  Chart(h, {
                    props: {
                      label: "Visitors a month, January to June",
                      type: "area",
                      config: visitorsConfig,
                      data: months,
                      category: "month",
                      series: ["mobile", "desktop"],
                      stacked: true,
                      fillOpacity: 0.5,
                      hideAxis: true,
                    },
                  }),
                  Separator(h),
                  h.div.class("grid gap-2").children(
                    h.div.class("flex gap-2 leading-none font-medium").children("Trending up by 5.2% this month", Icon(h, TrendingUp, { class: "size-4" })),
                    h.div.class("text-muted-foreground").children(
                      "Showing total visitors for the last 6 months. This is just some random text to test the layout. It spans multiple lines and should wrap around.",
                    ),
                  ),
                  Separator(h),
                ),
              h.form.class("flex flex-col gap-4").on("submit", DrawerMessage.Opened({ open: false })).children(
                text("header", "Header"),
                h.div.class("grid grid-cols-2 gap-4").children(
                  select("type", "Type", [
                    "Table of Contents", "Executive Summary", "Technical Approach", "Design", "Capabilities", "Focus Documents",
                    "Narrative", "Cover Page",
                  ]),
                  select("status", "Status", ["Done", "In Progress", "Not Started"]),
                ),
                h.div.class("grid grid-cols-2 gap-4").children(text("target", "Target"), text("limit", "Limit")),
                select("reviewer", "Reviewer", ["Eddie Lake", "Jamik Tashpulatov", "Emily Whalen"]),
              ),
            ),
            DrawerFooter(h).children(
              Button(h, { onPress: DrawerMessage.Opened({ open: false }) }).children("Submit"),
              DrawerClose(h, drawer, Button(h, { variant: "outline" })).children("Done"),
            ),
          ),
        ),
    });
  },
});
