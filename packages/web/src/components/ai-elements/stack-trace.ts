import type { Html } from "effect/ui/html";
import { FileCode, type IconNode, Layers, Terminal } from "lucide";
import { collapsibleRow, row, type Rows } from "../../lib/trace-rows.ts";
import { Trace } from "../ui/trace.ts";

export const parseFrame = (line: string) => {
  const [, name, file, lineNumber] = /^at (.+) \((.+):(\d+):(\d+)\)$/.exec(line) ?? [];
  return { line, name, file, lineNumber, internal: line.includes("node_modules") || line.includes("node:") };
};

/** An error with links to the app's own frames and the framework's folded away. Draw it inside `Trace`. */
export const StackTrace = <M>(
  h: Html.H<M>,
  options: { readonly id: string; readonly stack: string; readonly rows: Rows<M>; readonly icon?: IconNode },
) => {
  const { id, rows } = options;
  const [error = "", ...lines] = options.stack.split("\n").map((line) => line.trim());
  const frames = lines.map(parseFrame);
  const internal = frames.filter((frame) => frame.internal);
  return collapsibleRow(h, rows, {
    id,
    initial: true,
    line: row(h, { icon: options.icon ?? Terminal, status: "error", title: `Failed: ${error}` }),
    class: "flex flex-col gap-2",
    content: [
      h.p.class("font-mono text-xs text-destructive").children(error),
      Trace(h).children(
        frames.filter((frame) => !frame.internal).map((frame) => {
          const { file, line, lineNumber, name } = frame;
          return file === undefined
            ? row(h, { icon: FileCode, title: line })
            : h.a.attr("href", `#${file}:${lineNumber}`).children(row(h, { icon: FileCode, title: `${name} in ${file}:${lineNumber}` }));
        }),
        internal.length > 0 &&
          collapsibleRow(h, rows, {
            id: `${id}/internal`,
            line: row(h, { icon: Layers, title: `${internal.length} framework frames` }),
            content: h.ol.class("flex flex-col gap-1 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs").children(
              internal.map(({ line }) => h.li.class("whitespace-nowrap").children(line)),
            ),
          }),
      ),
    ],
  });
};
