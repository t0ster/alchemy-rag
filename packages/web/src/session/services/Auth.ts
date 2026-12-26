import { emailOTPClient } from "better-auth/client/plugins";
import { Context, Effect, Layer, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import * as BetterAuthClient from "@alchemy.run/better-auth/Client";

/** better-auth's browser client, on the app's own origin, with every call as an Effect. */
export const authClient = BetterAuthClient.make({ plugins: [emailOTPClient()] });

/** Why it didn't work. Each reason has its words in @lad2/texts, under `problems`. */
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
