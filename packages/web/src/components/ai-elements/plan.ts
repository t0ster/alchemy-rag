import type { Html } from "effect/ui/html";
import { Circle, CircleCheck, CircleDot, Route } from "lucide";
import { collapsibleRow, row, type Rows } from "../../lib/trace-rows.ts";
import { Trace } from "../ui/trace.ts";

export interface PlanData {
  readonly title: string;
  readonly steps: ReadonlyArray<{ readonly title: string; readonly status: "done" | "running" | "pending" }>;
}

/** The plan and how far it has got. Draw it inside `Trace`. */
export const Plan = <M>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly plan: PlanData;
    readonly streaming: boolean;
    readonly rows: Rows<M>;
    readonly description?: string;
  },
) => {
  const { description, plan, streaming } = options;
  const done = plan.steps.filter((step) => step.status === "done").length;
  const steps = Trace(h).children(
    plan.steps.map((step) =>
      row(h, {
        status: step.status === "pending" ? "pending" : streaming && step.status === "running" ? "running" : undefined,
        icon: step.status === "done" ? CircleCheck : step.status === "running" ? CircleDot : Circle,
        title: step.title,
      }),
    ),
  );
  return collapsibleRow(h, options.rows, {
    id: options.id,
    initial: true,
    line: row(h, {
      status: streaming && done < plan.steps.length ? "running" : undefined,
      icon: Route,
      title: plan.title,
      description: `${done} of ${plan.steps.length} done`,
    }),
    ...(description === undefined
      ? { content: steps }
      : { content: [h.p.children(description), steps], class: "flex flex-col gap-3" }),
  });
};
