import type { Html } from "effect/ui/html";
import type { ToolPart } from "../../lib/chat.ts";
import { collapsibleRow, commandOutput, row, type Rows, statusIcon } from "../../lib/trace-rows.ts";
import { type Child } from "../../lib/ui.ts";
import { Trace } from "../ui/trace.ts";

/** A subagent's run so far. `stdout` is missing while the command runs. */
export interface SubagentRun {
  readonly steps: ReadonlyArray<{ readonly command: string; readonly stdout?: string }>;
  readonly report?: string;
}

/** A subagent, with its tool calls and its report. Draw it inside `Trace`. */
export const Subagent = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly name: string;
    readonly part: Pick<ToolPart<unknown, SubagentRun>, "state" | "output" | "preliminary">;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    readonly description?: string;
    /** Goes above the steps: the model, the tools, the task. */
    readonly details?: ReadonlyArray<Child<M>>;
    /** Steps without their output, for a run whose output was not kept. */
    readonly plain?: boolean;
  },
) => {
  const { id, part, rows } = options;
  const done = part.state === "output-available" && !part.preliminary;
  const running = !done && part.state !== "output-error" && options.streaming;
  const status = done ? undefined : running ? "running" : "error";
  const line = row(h, {
    status,
    icon: statusIcon(status),
    title: `${done ? "Ran" : running ? "Running" : "Failed to run"} ${options.name}`,
    ...(options.description === undefined ? {} : { description: options.description }),
  });
  const run = part.output;
  if (run === undefined) return line;
  return collapsibleRow(h, rows, {
    id,
    initial: true,
    line,
    class: "flex flex-col gap-3",
    content: [
      ...(options.details ?? []),
      Trace(h).children(
        run.steps.map(({ command, stdout }, index) => {
          const status = stdout !== undefined ? undefined : running ? "running" : "error";
          const line = row(h, {
            status,
            icon: statusIcon(status),
            title: `${status === undefined ? "Ran" : running ? "Running" : "Failed to run"} ${command}`,
          });
          return stdout === undefined || options.plain
            ? line
            : collapsibleRow(h, rows, { id: `${id}/${index}`, line, content: commandOutput(h, stdout) });
        }),
      ),
      run.report && h.p.children(run.report),
    ],
  });
};
