import type { Html } from "effect/ui/html";
import { Check, CircleDashed, FileCode, FlaskConical, X } from "lucide";
import type { ToolPart } from "../../lib/chat.ts";
import { collapsibleRow, commandOutput, row, type Rows } from "../../lib/trace-rows.ts";
import { Trace } from "../ui/trace.ts";

export interface Test {
  readonly name: string;
  readonly status: "passed" | "failed" | "skipped";
  readonly error?: string;
}
export interface Suite { readonly name: string; readonly tests: ReadonlyArray<Test> }
export type TestsPart = ToolPart<{ readonly command: string }, { readonly suites: ReadonlyArray<Suite> }>;

const count = (tests: ReadonlyArray<Test>) => {
  const failed = tests.filter((test) => test.status === "failed").length;
  const skipped = tests.filter((test) => test.status === "skipped").length;
  return {
    failed,
    text: [`${tests.length} tests`, failed > 0 && `${failed} failed`, skipped > 0 && `${skipped} skipped`].filter(Boolean).join(", "),
  };
};

/** A test run: open down to its failures. Draw it inside `Trace`. */
export const TestResults = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly part: TestsPart;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    /** Whether a failed test starts open on its error. */
    readonly errorsOpen?: boolean;
  },
) => {
  const { errorsOpen = true, id, part, rows } = options;
  if (part.state !== "output-available" || part.output === undefined) {
    const running = options.streaming && part.state !== "output-error";
    return row(h, {
      icon: FlaskConical,
      status: running ? "running" : "error",
      title: `${running ? "Running" : "Failed to run"} ${part.input.command}`,
    });
  }
  const { suites } = part.output;
  const total = count(suites.flatMap((suite) => suite.tests));
  const test = (suite: Suite, { error, name, status }: Test) =>
    status === "failed"
      ? collapsibleRow(h, rows, {
          id: `${id}/${suite.name}/${name}`,
          initial: errorsOpen,
          line: row(h, { icon: X, status: "error", title: name }),
          content: commandOutput(h, error ?? ""),
        })
      : row(h, status === "skipped" ? { icon: CircleDashed, title: `Skipped ${name}` } : { icon: Check, title: name });
  return collapsibleRow(h, rows, {
    id,
    initial: total.failed > 0,
    line: row(h, { icon: FlaskConical, status: total.failed > 0 ? "error" : undefined, title: `Ran ${total.text}` }),
    content: Trace(h).children(
      suites.map((suite) => {
        const { failed, text } = count(suite.tests);
        return collapsibleRow(h, rows, {
          id: `${id}/${suite.name}`,
          initial: failed > 0,
          line: row(h, { icon: FileCode, status: failed > 0 ? "error" : undefined, title: `${suite.name}, ${text}` }),
          content: Trace(h).children(suite.tests.map((each) => test(suite, each))),
        });
      }),
    ),
  });
};
