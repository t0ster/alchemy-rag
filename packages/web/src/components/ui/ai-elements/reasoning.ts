import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { CircleCheck, LoaderCircle } from "lucide";
import { collapsibleRow, row, type Rows } from "../lib/trace-rows.ts";

/** The agent's thinking: open while it streams, closed after. Draw it inside `Trace`. */
export const Reasoning = <M>(
  h: Html.H<M>,
  options: {
    readonly t: Texts;
    readonly id: string;
    readonly text: string;
    readonly running: boolean;
    readonly rows: Rows<M>;
    readonly initial?: boolean;
    readonly icon?: boolean;
    readonly title?: string;
    readonly description?: string;
  },
) => {
  const { running, t, text } = options;
  const line = row(h, {
    status: running ? "running" : undefined,
    title: running ? t("ui.reasoning.thinking") : (options.title ?? t("ui.reasoning.thought")),
    ...(options.icon === false ? {} : { icon: running ? LoaderCircle : CircleCheck }),
    ...(options.description === undefined ? {} : { description: options.description }),
  });
  if (text === "") return line;
  return collapsibleRow(h, options.rows, {
    id: options.id,
    initial: options.initial ?? running,
    line,
    content: text,
    class: "whitespace-pre-wrap",
  });
};
