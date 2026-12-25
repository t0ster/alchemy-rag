import type { Html } from "effect/ui/html";
import { ArrowUpRight, Globe } from "lucide";
import type { ToolPart } from "../../lib/chat.ts";
import { collapsibleRow, commandOutput, row, type Rows, type RowStatus, statusIcon } from "../../lib/trace-rows.ts";
import { Icon, type Slot } from "../../lib/ui.ts";
import { Badge } from "../ui/badge.ts";
import { Trace, TraceIcon, TraceLine, TraceTitle } from "../ui/trace.ts";

/** What each of the steps' tools takes and returns. */
const step = <M>(h: Html.H<M>, part: ToolPart, status: RowStatus): { readonly title: string; readonly content: Slot<M> } => {
  const verb = (running: string, done: string, failed: string) =>
    status === "running" ? running : status === "error" ? failed : done;
  const { input, output } = part;
  switch (part.name) {
    case "searchWeb":
      return {
        title: `${verb("Searching", "Searched", "Failed to search")} the web for ${input.query}`,
        content: output && Trace(h).children(output.results.map((result: { title: string; url: string }) => SourceLink(h, { ...result, icon: true }))),
      };
    case "readBuildLog":
      return {
        title: `${verb("Reading", "Read", "Failed to read")} the build log for ${input.deployment}`,
        content: output && commandOutput(h, output.log),
      };
    default:
      return {
        title: `${verb("Searching", "Searched", "Failed to search")} the code for ${input.query}`,
        content: output && h.div.class("flex flex-wrap gap-1.5").children(
          output.files.map((file: string) => Badge(h, { variant: "secondary", class: "font-mono" }).children(file)),
        ),
      };
  }
};

/** A link that opens in a new tab, as a line of a trace. */
export const SourceLink = <M>(h: Html.H<M>, source: { readonly url: string; readonly title?: string; readonly icon?: boolean }) =>
  h.a.key(source.url).attrs({ href: source.url, target: "_blank", rel: "noreferrer" }).children(
    TraceLine(h).children(
      source.icon && TraceIcon(h).children(Icon(h, Globe)),
      TraceTitle(h).children(source.title ?? new URL(source.url).hostname, h.span.class("sr-only").children(" (opens in a new tab)")),
      TraceIcon(h).children(Icon(h, ArrowUpRight)),
    ),
  );

/** One line for the whole research, that opens on its steps. */
export const ChainOfThought = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly steps: ReadonlyArray<ToolPart>;
    readonly streaming: boolean;
    readonly answering: boolean;
    readonly rows: Rows<M>;
  },
) => {
  const { id, rows, steps, streaming } = options;
  const running = streaming && !options.answering;
  const failed = steps.filter((part) => part.state === "output-error").length;
  const status = running ? "running" : failed > 0 ? "error" : undefined;
  return Trace(h).children(
    collapsibleRow(h, rows, {
      id,
      initial: running,
      line: row(h, {
        status,
        icon: statusIcon(status),
        title: running ? "Researching" : `Researched in ${steps.length} steps${failed > 0 ? `, ${failed} failed` : ""}`,
      }),
      content: Trace(h).children(
        steps.map((part) => {
          const status = part.state === "output-available" ? undefined : part.state === "output-error" || !streaming ? "error" : "running";
          const { content, title } = step(h, part, status);
          const line = row(h, { status, icon: statusIcon(status), title });
          const details = part.state === "output-error" ? commandOutput(h, part.errorText ?? "", "destructive") : content;
          return details
            ? collapsibleRow(h, rows, { id: `${id}/${part.id}`, initial: part.name === "readBuildLog", line, content: details })
            : line;
        }),
      ),
    }),
  );
};
