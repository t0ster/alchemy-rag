import { textsIn } from "@lad2/texts/texts";
import { Effect, Layer, Redacted, Schema } from "effect";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GalleryVerticalEnd } from "lucide";
import { AuthCode } from "#components/LogIn";
import { Language } from "#language/components/Language";
import { AppNavigation } from "#routes";
import { CurrentUser } from "#session/queries/CurrentUser";
import { Auth, authClient, AuthProblem, Reason } from "#session/services/Auth";

const Code = Schema.Redacted(Schema.String);
const noCode = Redacted.make("");

const LogInCodeMessage = UiSchema.TaggedEnum({
  FoundEmail: { email: Schema.UndefinedOr(Schema.String) },
  ChangedCode: { code: Code },
  CompletedCode: { code: Code },
  FailedLogIn: { problem: Reason, needsNewCode: Schema.Boolean },
  ClickedNewCode: {},
  SucceededSendCode: {},
  FailedSendCode: { problem: Reason },
  ClickedAnotherEmail: {},
});

/** The address the last code went to, if one did. */
class CodeSentTo extends Command.Service<CodeSentTo>()("lad2/CodeSentTo", {
  args: {},
  success: Schema.UndefinedOr(Schema.String),
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const auth = yield* Auth;
      return () => auth.codeSentTo;
    }),
  );
}

const findEmail = CodeSentTo.make({}).pipe(Command.map((email) => LogInCodeMessage.FoundEmail({ email })));

/** The server's reasons to refuse a code. */
const refusals: Partial<Record<string, { readonly reason: Reason; readonly needsNewCode?: boolean }>> = {
  INVALID_OTP: { reason: "WrongCode" },
  OTP_EXPIRED: { reason: "CodeExpired", needsNewCode: true },
  TOO_MANY_ATTEMPTS: { reason: "TooManyWrongCodes", needsNewCode: true },
};

/** Logs you in with the code from the mail. An address without an account gets one, with an empty name. */
class LogInWithCode extends Command.Service<LogInWithCode>()("lad2/LogInWithCode", {
  args: { email: Schema.String, code: Schema.Redacted(Schema.String) },
  error: AuthProblem,
  invalidates: () => [CurrentUser],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const auth = yield* Auth;
      return ({ code, email }) =>
        authClient.signIn.emailOtp({ email, otp: Redacted.value(code) }).pipe(
          Effect.andThen(auth.forgetCode),
          Effect.mapError((error) =>
            error.status === 429
              ? new AuthProblem({ reason: "TooManyTries" })
              : new AuthProblem(refusals[error.code ?? ""] ?? { reason: "CodeNotChecked" }),
          ),
        );
    }),
  );
}

const logIn = (email: string, code: Redacted.Redacted<string>) =>
  LogInWithCode.make({ email, code }).pipe(
    Command.match({
      // The app sees who you are now, and moves on.
      onSuccess: () => Component.noop,
      onFailure: ({ needsNewCode = false, reason }) => LogInCodeMessage.FailedLogIn({ problem: reason, needsNewCode }),
    }),
    // Until then the page stays busy.
    Command.afterRefetch("5 seconds"),
  );

/** Mails another code to the same address. */
class SendCode extends Command.Service<SendCode>()("lad2/LogInCode/SendCode", {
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
      onSuccess: () => LogInCodeMessage.SucceededSendCode(),
      onFailure: ({ reason }) => LogInCodeMessage.FailedSendCode({ problem: reason }),
    }),
  );

/** The second step: the code from the mail, which logs you in as soon as it's complete. */
export const LogInCodePage = Html.component({
  name: "LogInCodePage",
  /** The page to open after the login. */
  props: Schema.Struct({ next: Schema.optional(Schema.String) }),
  model: Schema.Struct({
    /** Where the code went. Empty until the tab is asked for it. */
    email: Schema.String,
    code: Code,
    problem: Schema.NullOr(Reason),
    needsNewCode: Schema.Boolean,
    resent: Schema.Boolean,
  }),
  message: LogInCodeMessage,
  reads: { language: Language },
}).make({
  init: ($) => $.set({ email: "", code: noCode, problem: null, needsNewCode: false, resent: false }).run(findEmail),
  update: {
    // Nothing was sent, so there is no code to wait for.
    FoundEmail: ($, { email }) =>
      email === undefined
        ? $.run(AppNavigation.LogIn.replace({ search: { next: $.props.next } }).pipe(Command.asNoop))
        : $.evolve({ email }),
    ChangedCode: ($, { code }) => $.evolve({ code, problem: null, resent: false }),
    CompletedCode: ($, { code }) => $.run(logIn($.model.email, code)),
    FailedLogIn: ($, { needsNewCode, problem }) => $.evolve({ code: noCode, problem, needsNewCode }),
    ClickedNewCode: ($) => $.evolve({ resent: false }).run(sendCode($.model.email)),
    SucceededSendCode: ($) => $.evolve({ code: noCode, problem: null, needsNewCode: false, resent: true }),
    FailedSendCode: ($, { problem }) => $.evolve({ problem }),
    ClickedAnotherEmail: ($) => $.run(AppNavigation.LogIn.push({ search: { next: $.props.next } }).pipe(Command.asNoop)),
  },
  head: ({ reads }) => [Head.title(textsIn(reads.language)("logInCode.title"))],
  view: (h, { code, email, needsNewCode, problem, resent }) => {
    const t = textsIn(h.reads.language);
    return email === ""
      ? h.main.key("looking")
      : AuthCode(h, {
          t,
          logo: GalleryVerticalEnd,
          company: "lad2",
          focus: true,
          email,
          code,
          error: problem === null ? undefined : t(`problems.${problem}`),
          needsNewCode,
          resent,
          busy: h.isRunning(LogInWithCode) ? "checking" : h.isRunning(SendCode) ? "sending" : undefined,
          onCode: (code) => LogInCodeMessage.ChangedCode({ code }),
          onComplete: (code) => LogInCodeMessage.CompletedCode({ code }),
          onResend: LogInCodeMessage.ClickedNewCode(),
          onBack: LogInCodeMessage.ClickedAnotherEmail(),
        });
  },
}).pipe(Component.provide(Layer.mergeAll(CodeSentTo.layer, LogInWithCode.layer, SendCode.layer).pipe(Layer.provide(Auth.layer))));
