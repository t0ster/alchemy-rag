import type { Html } from "effect/ui/html";
import { Circle, CircleCheck, CircleDot, ListChecks, ListTodo } from "lucide";
import { collapsibleRow, row, type Rows } from "../../lib/trace-rows.ts";
import { Trace } from "../ui/trace.ts";

export interface Todo {
  readonly content: string;
  readonly status: "pending" | "in_progress" | "completed";
  readonly description?: string;
}

/** The agent's todo list, split into what is left and what is done. */
export const Queue = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly todos: ReadonlyArray<Todo>;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    readonly completedOpen?: boolean;
    readonly class?: string;
  },
) => {
  const { id, rows, streaming, todos } = options;
  const item = (todo: Todo) => {
    const line = row(h, {
      status: streaming && todo.status === "in_progress" ? "running" : undefined,
      icon: todo.status === "completed" ? CircleCheck : todo.status === "in_progress" ? CircleDot : Circle,
      title: todo.content,
    });
    return todo.description === undefined
      ? line
      : collapsibleRow(h, rows, { id: `${id}/${todo.content}`, line, content: todo.description });
  };
  const pending = todos.filter((todo) => todo.status !== "completed");
  const completed = todos.filter((todo) => todo.status === "completed");
  return Trace(h, { class: options.class }).children(
    pending.length > 0 &&
      collapsibleRow(h, rows, {
        id: `${id}/pending`,
        initial: true,
        line: row(h, { icon: ListTodo, title: `${pending.length} to do` }),
        content: Trace(h).children(pending.map(item)),
      }),
    completed.length > 0 &&
      collapsibleRow(h, rows, {
        id: `${id}/completed`,
        initial: options.completedOpen ?? true,
        line: row(h, { icon: ListChecks, title: `${completed.length} completed` }),
        content: Trace(h).children(completed.map(item)),
      }),
  );
};
