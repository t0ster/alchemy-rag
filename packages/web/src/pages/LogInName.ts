import { textsIn } from "@lad2/texts/texts";
import { Effect, Schema } from "effect";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GalleryVerticalEnd } from "lucide";
import { AuthName } from "#components/LogIn";
import { Language } from "#language/components/Language";
import { CurrentUser } from "#session/queries/CurrentUser";
import { authClient, AuthProblem, Reason } from "#session/services/Auth";

const LogInNameMessage = UiSchema.TaggedEnum({
  ChangedName: { name: Schema.String },
  SubmittedName: {},
  FailedSaveName: { problem: Reason },
});

/** Gives whoever is logged in a name. */
class SaveName extends Command.Service<SaveName>()("lad2/SaveName", {
  args: { name: Schema.String },
  error: AuthProblem,
  invalidates: () => [CurrentUser],
}) {
  static readonly layer = this.toLayer(({ name }) =>
    authClient.updateUser({ name }).pipe(
      Effect.asVoid,
      Effect.mapError(() => new AuthProblem({ reason: "NameNotSaved" })),
    ),
  );
}

const saveName = (name: string) =>
  SaveName.make({ name }).pipe(
    Command.match({
      // The app sees your name, and moves on.
      onSuccess: () => Component.noop,
      onFailure: ({ reason }) => LogInNameMessage.FailedSaveName({ problem: reason }),
    }),
    // Until then the button stays busy.
    Command.afterRefetch("5 seconds"),
  );

/** The last step, for someone new: your name. You're already logged in here. */
export const LogInNamePage = Html.component({
  name: "LogInNamePage",
  /** Whose account this is. */
  props: Schema.Struct({ email: Schema.String }),
  model: Schema.Struct({ name: Schema.String, problem: Schema.NullOr(Reason) }),
  message: LogInNameMessage,
  reads: { language: Language },
}).make({
  init: () => ({ name: "", problem: null }),
  update: {
    ChangedName: ($, { name }) => $.evolve({ name, problem: null }),
    SubmittedName: ($) => {
      const name = $.model.name.trim();
      return name === "" ? $.evolve({ problem: "MissingName" }) : $.evolve({ problem: null }).run(saveName(name));
    },
    FailedSaveName: ($, { problem }) => $.evolve({ problem }),
  },
  head: ({ reads }) => [Head.title(textsIn(reads.language)("logInName.title"))],
  view: (h, { name, problem }) => {
    const t = textsIn(h.reads.language);
    return AuthName(h, {
      t,
      logo: GalleryVerticalEnd,
      company: "lad2",
      focus: true,
      email: h.props.email,
      name,
      error: problem === null ? undefined : t(`problems.${problem}`),
      busy: h.isRunning(SaveName),
      onName: (name) => LogInNameMessage.ChangedName({ name }),
      onSubmit: LogInNameMessage.SubmittedName(),
    });
  },
}).pipe(Component.provide(SaveName.layer));
