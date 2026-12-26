import { textsIn } from "@lad2/texts/texts";
import { Effect, Layer, Schema } from "effect";
import { Command, Component, Head, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GalleryVerticalEnd } from "lucide";
import { AuthStart } from "#components/LogIn";
import { Language } from "#language/components/Language";
import { AppNavigation } from "#routes";
import { Auth, authClient, AuthProblem, Reason } from "#session/services/Auth";

const LogInMessage = UiSchema.TaggedEnum({
  ChangedEmail: { email: Schema.String },
  SubmittedEmail: {},
  SucceededSendCode: {},
  FailedSendCode: { problem: Reason },
  ClickedGoogle: {},
  SucceededStartGoogle: { url: Schema.String },
  FailedStartGoogle: { problem: Reason },
});

/** Mails a code to this address, for the next page to ask for. */
class SendCode extends Command.Service<SendCode>()("lad2/LogIn/SendCode", {
  args: { email: Schema.String },
  error: AuthProblem,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const auth = yield* Auth;
      return ({ email }) => auth.sendCode(email);
    }),
  );
}

const sendCode = (email: string) =>
  SendCode.make({ email }).pipe(
    Command.match({
      onSuccess: () => LogInMessage.SucceededSendCode(),
      onFailure: ({ reason }) => LogInMessage.FailedSendCode({ problem: reason }),
    }),
  );

/**
 * The address at Google to go to. Google sends people to the server, which logs them in and sends
 * them `back` to our page, also when it didn't work.
 */
class StartGoogle extends Command.Service<StartGoogle>()("lad2/StartGoogle", {
  args: { back: Schema.String },
  success: Schema.String,
  error: AuthProblem,
}) {
  static readonly layer = this.toLayer(({ back }) =>
    // The page goes to Google itself, so the client doesn't have to.
    authClient.signIn
      .social({ provider: "google", callbackURL: back, errorCallbackURL: back, disableRedirect: true })
      .pipe(
        Effect.flatMap(({ url }) => Effect.fromNullishOr(url)),
        Effect.mapError(() => new AuthProblem({ reason: "GoogleFailed" })),
      ),
  );
}

const startGoogle = (back: string) =>
  StartGoogle.make({ back }).pipe(
    Command.match({
      onSuccess: (url) => LogInMessage.SucceededStartGoogle({ url }),
      onFailure: ({ reason }) => LogInMessage.FailedStartGoogle({ problem: reason }),
    }),
  );

/** The first step: Google, or your email address to get a code. */
export const LogInPage = Html.component({
  name: "LogInPage",
  props: Schema.Struct({
    /** The page to open after the login. */
    next: Schema.optional(Schema.String),
    /** Someone was sent back by Google without being logged in. */
    backFromGoogle: Schema.Boolean,
  }),
  model: Schema.Struct({
    email: Schema.String,
    emailProblem: Schema.NullOr(Reason),
    googleProblem: Schema.NullOr(Reason),
  }),
  message: LogInMessage,
  reads: { language: Language },
}).make({
  init: ($) => ({
    email: "",
    emailProblem: null,
    googleProblem: $.props.backFromGoogle ? "GoogleFailed" : null,
  }),
  update: {
    ChangedEmail: ($, { email }) => $.evolve({ email, emailProblem: null }),
    SubmittedEmail: ($) => {
      const email = $.model.email.trim();
      return /^\S+@\S+\.\S+$/.test(email)
        ? $.evolve({ email, emailProblem: null, googleProblem: null }).run(sendCode(email))
        : $.evolve({ emailProblem: "InvalidEmail" });
    },
    SucceededSendCode: ($) => $.run(AppNavigation.LogInCode.push({ search: { next: $.props.next } }).pipe(Command.asNoop)),
    FailedSendCode: ($, { problem }) => $.evolve({ emailProblem: problem }),
    ClickedGoogle: ($) =>
      $.evolve({ emailProblem: null, googleProblem: null }).run(
        startGoogle(AppNavigation.LogIn.href({ search: { next: $.props.next } })),
      ),
    SucceededStartGoogle: ($, { url }) => $.run(Router.Load.make({ href: url }).pipe(Command.asNoop)),
    FailedStartGoogle: ($, { problem }) => $.evolve({ googleProblem: problem }),
  },
  head: ({ reads }) => [Head.title(textsIn(reads.language)("logIn.title"))],
  view: (h, { email, emailProblem, googleProblem }) => {
    const t = textsIn(h.reads.language);
    return AuthStart(h, {
      t,
      logo: GalleryVerticalEnd,
      company: "lad2",
      focus: true,
      email,
      emailError: emailProblem === null ? undefined : t(`problems.${emailProblem}`),
      googleError: googleProblem === null ? undefined : t(`problems.${googleProblem}`),
      busy: h.isRunning(SendCode) ? "email" : h.isRunning(StartGoogle) ? "google" : undefined,
      onEmail: (email) => LogInMessage.ChangedEmail({ email }),
      onSubmit: LogInMessage.SubmittedEmail(),
      onGoogle: LogInMessage.ClickedGoogle(),
    });
  },
}).pipe(Component.provide(Layer.merge(SendCode.layer, StartGoogle.layer).pipe(Layer.provide(Auth.layer))));
