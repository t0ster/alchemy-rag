import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { type IconNode, Terminal } from "lucide";
import type { ToolPart } from "../lib/chat.ts";
import { collapsibleRow, commandOutput, row, type Rows } from "../lib/trace-rows.ts";

export type CommandPart = ToolPart<{ readonly command: string }, { readonly stdout: string }>;

/** A command the agent runs. It opens on the output once there is one. Draw it inside `Trace`. */
export const RunCommandTool = <M>(
  h: Html.H<M>,
  options: {
    readonly t: Texts;
    readonly part: CommandPart;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    readonly id?: string;
    readonly initial?: boolean;
    readonly icon?: IconNode;
  },
) => {
  const { icon = Terminal, part, rows, streaming, t } = options;
  const { command } = part.input;
  if (part.state === "output-denied" || (part.state === "approval-responded" && !part.approved)) {
    return row(h, { icon, title: t("ui.command.denied", { command }) });
  }
  if (part.state === "output-available" || part.state === "output-error") {
    const failed = part.state === "output-error";
    return collapsibleRow(h, rows, {
      id: options.id ?? part.id,
      initial: options.initial ?? false,
      line: row(h, { icon, status: failed ? "error" : undefined, title: t(failed ? "ui.command.failed" : "ui.command.ran", { command }) }),
      content: commandOutput(h, (failed ? part.errorText : part.output?.stdout) ?? ""),
    });
  }
  return row(h, { icon, status: streaming ? "running" : "error", title: t(streaming ? "ui.command.running" : "ui.command.failed", { command }) });
};
