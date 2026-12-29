import type { Html } from "effect/ui/html";
import { Search } from "lucide";
import type { ToolPart } from "../lib/chat.ts";
import { collapsibleRow, row, type Rows } from "../lib/trace-rows.ts";

type DocumentSearchPart = ToolPart<
  { readonly query: string },
  { readonly results: ReadonlyArray<{ readonly title: string; readonly description: string }> }
>;

export const SearchDocumentsTool = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly part: DocumentSearchPart;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
  },
) => {
  const { id, part, streaming, rows } = options;
  const { query } = part.input;

  if (part.state === "output-error") {
    return row(h, { icon: Search, status: "error", title: `Failed to search documents for “${query}”` });
  }
  if (!part.output) {
    return row(h, {
      icon: Search,
      status: streaming ? "running" : undefined,
      title: `${streaming ? "Searching" : "Stopped searching"} documents for “${query}”`,
    });
  }

  return collapsibleRow(h, rows, {
    id,
    line: row(h, { icon: Search, title: `Searched documents for “${query}”` }),
    content: part.output.results.map((result) =>
      h.div.class("py-1 text-sm").children(
        h.div.class("font-medium").children(result.title),
        h.p.class("text-muted-foreground").children(result.description),
      )),
  });
};
