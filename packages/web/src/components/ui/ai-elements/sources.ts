import type { Html } from "effect/ui/html";
import { Globe } from "lucide";
import type { ChatMessage, SourcePart } from "../lib/chat.ts";
import { collapsibleRow, row, type Rows } from "../lib/trace-rows.ts";
import { Trace } from "../trace.ts";
import { SourceLink } from "./chain-of-thought.ts";

/** A message's sources, each once. */
export const sourcesOf = (message: ChatMessage) =>
  message.parts
    .filter((part): part is SourcePart => part.type === "source-url")
    .filter((part, index, all) => all.findIndex((other) => other.url === part.url) === index);

export const Sources = <M>(
  h: Html.H<M>,
  options: { readonly id: string; readonly sources: ReadonlyArray<SourcePart>; readonly rows: Rows<M> },
) =>
  Trace(h).children(
    collapsibleRow(h, options.rows, {
      id: options.id,
      initial: true,
      line: row(h, { icon: Globe, title: options.sources.length === 1 ? "Used 1 source" : `Used ${options.sources.length} sources` }),
      content: Trace(h).children(options.sources.map((source) =>
        SourceLink(h, source.reference ? { ...source, title: `[${source.reference}] ${source.title ?? source.url}` } : source),
      )),
    }),
  );
