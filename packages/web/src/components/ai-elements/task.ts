import type { Html } from "effect/ui/html";
import { collapsibleRow, row, type Rows, statusIcon } from "../../lib/trace-rows.ts";
import { Trace } from "../ui/trace.ts";

export interface TaskData {
  readonly title: string;
  readonly steps: ReadonlyArray<{ readonly title: string; readonly status: "done" | "running" | "error" }>;
}

/** A task and its steps: open while it runs. Draw it inside `Trace`. */
export const Task = <M>(
  h: Html.H<M>,
  options: { readonly id: string; readonly task: TaskData; readonly streaming: boolean; readonly rows: Rows<M> },
) => {
  // A step that still runs after the stream has ended was cut off.
  const steps = options.task.steps.map(({ status, title }) => ({
    title,
    status: status === "done" ? undefined : status === "running" && options.streaming ? ("running" as const) : ("error" as const),
  }));
  const status = steps.find((step) => step.status === "error")?.status ?? steps.find((step) => step.status === "running")?.status;
  return collapsibleRow(h, options.rows, {
    id: options.id,
    initial: status === "running",
    line: row(h, { status, icon: statusIcon(status), title: options.task.title }),
    content: Trace(h).children(steps.map((step) => row(h, step))),
  });
};
