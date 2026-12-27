import { BetterAuth, type BetterAuthApiError } from "@alchemy.run/better-auth";
import { pickLanguage } from "@lad2/texts/Language";
import { textsIn } from "@lad2/texts/texts";
import { RuntimeContext } from "alchemy";
import type { HttpEffect } from "alchemy/Http";
import { emailOTP } from "better-auth/plugins/email-otp";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Mail } from "./Mail.ts";

/** Logging in, logging out, and who is logged in. */
export class Auth extends Context.Service<
  Auth,
  {
    /** Answers every request under /api/auth. */
    readonly fetch: HttpEffect<RuntimeContext>;
    /** Who the login cookie in these headers belongs to, or `null` when nobody is logged in. */
    readonly getSession: (
      headers: Headers,
    ) => Effect.Effect<
      { readonly user: { readonly id: string; readonly name: string } } | null,
      BetterAuthApiError,
      RuntimeContext
    >;
  }
>()("Lad2/Auth") {
  /**
   * better-auth does the work, and keeps users and sessions in the database it is given.
   * The secret signs the login cookie. Leave it out and alchemy makes one, once, and keeps it.
   */
  static readonly layer = (options?: { readonly secret: string }) =>
    Layer.effect(
      Auth,
      Effect.gen(function* () {
        // The site's public address. As it is https, the login cookie is sent over https only.
        const baseURL = yield* Config.String("SITE_URL");
        const google = yield* Config.all({
          clientId: Config.String("GOOGLE_CLIENT_ID"),
          clientSecret: Config.Redacted("GOOGLE_CLIENT_SECRET"),
        });
        const mail = yield* Mail;
        const { api, fetch } = yield* BetterAuth({
          basePath: "/api/auth",
          baseURL,
          // Log in with Google. It sends people back to /api/auth/callback/google, and only does so
          // when that address is registered in Google's console.
          socialProviders: {
            google: { clientId: google.clientId, clientSecret: Redacted.value(google.clientSecret) },
          },
          // When Google doesn't log someone in, they land here, with ?error= in the address.
          onAPIError: { errorURL: "/login" },
          plugins: [
            // Log in with a code from a mail. A new address becomes a new user.
            emailOTP({
              otpLength: 6,
              expiresIn: 5 * 60,
              allowedAttempts: 3,
              // The database gets a hash of the code, never the code itself.
              storeOTP: "hashed",
              // better-auth works with promises and our Mail with Effect, so the mail is run as a promise.
              // Mail only works inside a running Worker. This is one, and `phantom` tells the types so.
              sendVerificationOTP: ({ email, otp }, request) => {
                // In the language the visitor chose on the site, else in the first one their browser asks for.
                const cookie = request?.getHeader("cookie");
                const wanted = request?.getHeader("accept-language")?.split(",") ?? [];
                const t = textsIn(pickLanguage(cookie, wanted));
                return mail
                  .send({ to: email, subject: t("mail.subject", { otp }), text: t("mail.text", { otp }) })
                  .pipe(Effect.provide(RuntimeContext.phantom), Effect.runPromise);
              },
            }),
            // By itself better-auth answers "sent" even when the mail failed. This waits for the mail,
            // so a failed one fails the request.
            {
              id: "wait-for-mail",
              init: () => ({ context: { runInBackgroundOrAwait: (sending) => sending } }),
            },
          ],
          // One visitor gets 3 codes and 3 tries to log in a minute. By itself this is only on in production.
          // The database keeps the count, because each running copy of the Worker has its own memory.
          rateLimit: { enabled: true, storage: "database" },
          // Where Cloudflare puts the visitor's address.
          advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
          ...options,
        });
        return {
          fetch,
          // A login in use is made to last longer, which takes a new cookie. Only `fetch` can send one,
          // so this leaves the login as it is.
          getSession: (headers) => api.getSession({ headers, query: { disableRefresh: true } }),
        };
      }),
    );
}
