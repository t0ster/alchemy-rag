import type { Html } from "effect/ui/html";
import { Terminal as TerminalIcon } from "lucide";
import type { ToolPart } from "../../lib/chat.ts";
import { collapsibleRow, commandOutput, row, type Rows } from "../../lib/trace-rows.ts";

export type TerminalPart = ToolPart<{ readonly command: string }, { readonly exitCode: number }>;

/** A command with its output as it streams: open while it runs. Draw it inside `Trace`. */
export const Terminal = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly part: TerminalPart;
    readonly output: string;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    readonly initial?: boolean;
  },
) => {
  const { output, part } = options;
  const { command } = part.input;
  const running = options.streaming && part.state === "input-available";
  const exitCode = part.state === "output-available" ? part.output?.exitCode : undefined;
  const title = exitCode === undefined
    ? `${running ? "Running" : "Failed to run"} ${command}`
    : exitCode === 0
      ? `Ran ${command}`
      : `${command} exited with code ${exitCode}`;
  const line = row(h, { icon: TerminalIcon, status: running ? "running" : exitCode === 0 ? undefined : "error", title });
  return collapsibleRow(h, options.rows, {
    id: options.id,
    initial: options.initial ?? (running && output.length > 0),
    line,
    content: commandOutput(h, part.state === "output-error" ? (part.errorText ?? "") : output),
  });
};
