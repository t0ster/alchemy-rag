import { emailOTPClient } from "better-auth/client/plugins";
import { Context, Effect, Layer, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import * as BetterAuthClient from "@alchemy.run/better-auth/Client";

/** better-auth's browser client, on the app's own origin, with every call as an Effect. */
export const authClient = BetterAuthClient.make({ plugins: [emailOTPClient()] });

/** Why it didn't work. */
export const Reason = Schema.Literals([
  "InvalidEmail",
  "MissingName",
  "GoogleFailed",
  "TooManyTries",
  "CodeNotSent",
  "WrongCode",
  "CodeExpired",
  "TooManyWrongCodes",
  "CodeNotChecked",
  "NameNotSaved",
  "NotLoggedOut",
  "ServerUnreachable",
]);
export type Reason = typeof Reason.Type;

const texts: Record<Reason, string> = {
  InvalidEmail: "Enter a full email address, such as name@example.com.",
  MissingName: "Enter your name.",
  GoogleFailed: "Google didn't log you in. Try again, or use your email.",
  TooManyTries: "Too many tries. Wait a minute, then try again.",
  CodeNotSent: "We couldn't send the code. Try again.",
  WrongCode: "That code isn't right. Check it and try again.",
  CodeExpired: "This code has expired.",
  TooManyWrongCodes: "Too many wrong codes. This one no longer works.",
  CodeNotChecked: "We couldn't check the code. Try again.",
  NameNotSaved: "We couldn't save your name. Try again.",
  NotLoggedOut: "We couldn't log you out. Try again.",
  ServerUnreachable: "We couldn't reach the server. Reload to try again.",
};

/** The words for a reason. A page asks for them as it draws, so that they can follow the language. */
export const problemText = (reason: Reason) => texts[reason];

export class AuthProblem extends Schema.TaggedError<AuthProblem>()("AuthProblem", {
  reason: Reason,
  /** The code in the mail no longer works. */
  needsNewCode: Schema.optional(Schema.Boolean),
}) {}

/** Where the tab keeps the address a code went to, so that a reload doesn't lose it. */
const sentTo = "lad2/code-sent-to";

/** What the login pages share: mailing a code, and where the last one went. */
export class Auth extends Context.Service<
  Auth,
  {
    /** Mails a code to this address, and remembers the address. */
    readonly sendCode: (email: string) => Effect.Effect<void, AuthProblem>;
    /** The address the last code went to, if one did. */
    readonly codeSentTo: Effect.Effect<string | undefined>;
    /** Forgets that address, once the code has been used. */
    readonly forgetCode: Effect.Effect<void>;
  }
>()("lad2/Auth") {
  static readonly layer = Layer.effect(
    Auth,
    Effect.gen(function* () {
      const tab = yield* KeyValueStore.KeyValueStore;
      return {
        sendCode: (email) =>
          authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }).pipe(
            Effect.andThen(tab.set(sentTo, email)),
            Effect.mapError((error) => {
              const status = error._tag === "BetterAuthClientError" ? error.status : undefined;
              if (status === 400) return new AuthProblem({ reason: "InvalidEmail" });
              if (status === 429) return new AuthProblem({ reason: "TooManyTries" });
              // The mail failed, or the server can't be reached.
              return new AuthProblem({ reason: "CodeNotSent" });
            }),
          ),
        codeSentTo: tab.get(sentTo).pipe(Effect.orElseSucceed(() => undefined)),
        forgetCode: Effect.ignore(tab.remove(sentTo)),
      };
    }),
  );
}
