import { CounterId } from "@lad2/domain/Counter/Counter.id";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Schema from "effect/Schema";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Alert, AlertAction, AlertTitle } from "#components/ui/alert";
import { Button, ButtonLink } from "#components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#components/ui/card";
import { Lad2UI } from "#Lad2UI";
import { AppRoute } from "#routes";

const Action = Schema.Literals(["increment", "decrement"]);
type Action = typeof Action.Type;

const Problem = Schema.Struct({
  action: Action,
  reason: Schema.Literals(["Rejected", "Denied", "Reused", "Unknown"]),
  commandId: Schema.String,
});

export const CounterMessage = UiSchema.TaggedEnum({
  ClickedChange: { action: Action },
  ClickedRetry: { action: Action, commandId: Schema.String },
  SucceededChange: {},
  FailedChange: { problem: Problem },
});

// `commandId` repeats a write whose outcome is unknown, so it never applies twice.
const change = (counterId: CounterId, action: Action, commandId?: string) => {
  const args = { input: { counterId }, ...(commandId === undefined ? {} : { commandId }) };
  const result = {
    onSuccess: () => CounterMessage.SucceededChange(),
    onFailure: (failure: { readonly _tag: typeof Problem.Type.reason; readonly commandId: string }) =>
      CounterMessage.FailedChange({
        problem: { action, reason: failure._tag, commandId: failure.commandId },
      }),
  };
  return action === "increment"
    ? Lad2UI.IncrementCounter.make(args).pipe(Command.match(result))
    : Lad2UI.DecrementCounter.make(args).pipe(Command.match(result));
};

const problemText = ({ reason }: typeof Problem.Type) =>
  reason === "Rejected"
    ? "The counter is already at zero."
    : reason === "Denied"
      ? "You're logged out. Reload to log in again."
      : reason === "Unknown"
        ? "Couldn't confirm that change."
        : "That change was refused.";

export const CounterPageNoDeps = Html.component({
  name: "CounterPage",
  props: Schema.Struct({ counterId: CounterId }),
  model: Schema.Struct({ problem: Schema.NullOr(Problem) }),
  message: CounterMessage,
  queries: {
    total: { query: Lad2UI.CounterTotal, args: ({ props }) => ({ key: props.counterId }) },
  },
}).make({
  init: () => ({ problem: null }),
  update: {
    ClickedChange: ($, { action }) =>
      $.evolve({ problem: null }).run(change($.props.counterId, action)),
    ClickedRetry: ($, { action, commandId }) =>
      $.evolve({ problem: null }).run(change($.props.counterId, action, commandId)),
    SucceededChange: ($) => $.evolve({ problem: null }),
    FailedChange: ($, { problem }) => $.evolve({ problem }),
  },
  head: ({ props }) => [Head.title(`Counter: ${props.counterId}`)],
  view: (h, model) => {
    const total = h.queries.total;
    // A counter nobody has touched has no view state yet: it reads as zero.
    const count = Option.map(AsyncResult.value(total), ({ state }) =>
      Option.match(state, { onNone: () => 0, onSome: (view) => view.count }),
    );
    const status =
      total._tag === "Failure"
        ? "Live updates stopped. Reload to reconnect."
        : Option.isNone(count)
          ? "Connecting…"
          : total.waiting
            ? "Reconnecting…"
            : "Live: changes show up for everyone right away.";
    const problem = model.problem;
    return h.main.class("flex min-h-svh flex-col items-center justify-center gap-4 p-4").children(
      Card(h, { class: "w-full max-w-sm" }).children(
        CardHeader(h).children(
          h.h1.children(CardTitle(h).children(`Counter: ${h.props.counterId}`)),
          CardDescription(h).children(status),
        ),
        CardContent(h, { class: "grid gap-4" }).children(
          h.p
            .class("py-4 text-center text-7xl font-bold tracking-tighter tabular-nums")
            .attr("role", "status")
            .attr("aria-label", "Count")
            .children(Option.match(count, { onNone: () => "–", onSome: String })),
          problem !== null &&
            // The title alone is the alert, so the button isn't read out with it.
            Alert(h, { variant: "destructive" }).attr("role", undefined).children(
              AlertTitle(h).attr("role", "alert").children(problemText(problem)),
              problem.reason === "Unknown" &&
                AlertAction(h).children(
                  Button(h, {
                    size: "xs",
                    variant: "outline",
                    onPress: CounterMessage.ClickedRetry({
                      action: problem.action,
                      commandId: problem.commandId,
                    }),
                  }).children("Try again"),
                ),
            ),
        ),
        CardFooter(h, { class: "gap-2" }).children(
          Button(h, {
            variant: "outline",
            class: "flex-1",
            disabled: Option.getOrElse(count, () => 0) === 0,
            onPress: CounterMessage.ClickedChange({ action: "decrement" }),
          }).children("Take one"),
          Button(h, {
            class: "flex-1",
            onPress: CounterMessage.ClickedChange({ action: "increment" }),
          }).children("Add one"),
        ),
      ),
      ButtonLink(h, { variant: "link", size: "sm" }).attr("href", AppRoute.Gallery.href()).children("See the UI components"),
    );
  },
});

export const CounterPage = CounterPageNoDeps.pipe(Component.provide(Lad2UI.layer));
