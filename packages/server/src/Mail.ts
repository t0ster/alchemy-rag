import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

/** Sends a mail to one person. */
export class Mail extends Context.Service<
  Mail,
  {
    readonly send: (mail: {
      readonly to: string;
      readonly subject: string;
      readonly text: string;
    }) => Effect.Effect<void, Cloudflare.Email.SendEmailError, Alchemy.RuntimeContext>;
  }
>()("Lad2/Mail") {}

/** Through Cloudflare. In dev the text is only saved in .alchemy/local/email, unless SEND_REAL_MAIL is true. */
export const MailLive = Layer.effect(
  Mail,
  Effect.gen(function* () {
    const from = yield* Config.all({
      name: Config.String("MAIL_FROM_NAME"),
      email: Config.String("MAIL_FROM_EMAIL"),
    });
    const sendRealMail = Config.Boolean("SEND_REAL_MAIL").pipe(Config.withDefault(false), Effect.orDie);
    const sender = yield* Cloudflare.Email.SendEmail("Mail", { allowedSenderAddresses: [from.email] }).pipe(
      Alchemy.remote(sendRealMail),
    );
    const cloudflare = yield* Cloudflare.Email.Send(sender);
    return Mail.of({ send: (mail) => Effect.asVoid(cloudflare.send({ from, ...mail })) });
  }),
);
