import type { Html } from "effect/ui/html";
import { CircleAlert, CircleCheck, type IconNode, LoaderCircle } from "lucide";
import { CodeBlock, CodeBlockContent } from "../components/ui/code-block.ts";
import {
  TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleRoot, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle,
} from "../components/ui/trace.ts";
import { Icon, type Slot } from "./ui.ts";

/** Which rows are open. The caller keeps it, by the row's id, as React's `useState` in each row would. */
export interface Rows<M> {
  /** `initial` holds until the reader has opened or closed the row. */
  readonly isOpen: (id: string, initial: boolean) => boolean;
  readonly toggle: (id: string, open: boolean) => M;
}

export type RowStatus = "running" | "error" | undefined;

export const row = <M>(
  h: Html.H<M>,
  options: { readonly status?: RowStatus | "pending"; readonly icon?: IconNode; readonly title: string; readonly description?: string },
) =>
  TraceLine(h, { status: options.status }).children(
    options.icon && TraceIcon(h).children(Icon(h, options.icon, { class: options.icon === LoaderCircle ? "animate-spin" : undefined })),
    TraceTitle(h).children(options.title),
    options.description !== undefined && TraceDescription(h).children(options.description),
  );

/** A row that opens on its details. */
export const collapsibleRow = <M>(
  h: Html.H<M>,
  rows: Rows<M>,
  options: {
    readonly id: string;
    readonly initial?: boolean;
    readonly line: Slot<M>;
    readonly content: Slot<M>;
    readonly class?: string;
  },
) =>
  TraceCollapsible(h, {
    key: options.id,
    props: { open: rows.isOpen(options.id, options.initial ?? false) },
    onEmit: { Toggled: ({ open }) => rows.toggle(options.id, open), Settled: () => undefined },
    view: (collapsible) =>
      TraceCollapsibleRoot(h, collapsible).children(
        TraceCollapsibleTrigger(h, collapsible).children(options.line),
        TraceCollapsibleContent(h, collapsible, { class: options.class })?.children(options.content),
      ),
  });

export const statusIcon = (status: RowStatus) =>
  status === "running" ? LoaderCircle : status === "error" ? CircleAlert : CircleCheck;

export const commandOutput = <M>(h: Html.H<M>, text: string, variant: "default" | "destructive" = "default") =>
  CodeBlock(h, { size: "sm", variant }).children(CodeBlockContent(h, { wrap: true, class: "max-h-64" }).children(text));
