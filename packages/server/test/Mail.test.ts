import * as Cloudflare from "@alchemy.run/cloudflare";
import { expect, it } from "@effect/vitest";
import { RuntimeContext } from "alchemy";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Mail, MailLive } from "../src/Mail.ts";

// Stands in for Cloudflare: it keeps what it is asked to send, or refuses it.
const cloudflare = (send: Cloudflare.Email.SendClient["send"]) =>
  Layer.succeed(Cloudflare.Email.Send, () =>
    Effect.succeed({ raw: Effect.die("unused"), sendRaw: () => Effect.die("unused"), send }),
  );

const from = { name: "Test", email: "hello@mail.test" };
const settings = { MAIL_FROM_NAME: from.name, MAIL_FROM_EMAIL: from.email };
const env = ConfigProvider.layer(ConfigProvider.fromUnknown(settings));

const hello = { to: "ann@example.com", subject: "Hello", text: "Hi Ann" };

it.effect("a mail leaves from the sender in the env", () => {
  const sent: Array<Cloudflare.Email.SendEmailMessage> = [];
  const keep = cloudflare((message) => Effect.sync(() => (sent.push(message), { messageId: "m-1" })));
  return Effect.gen(function* () {
    yield* (yield* Mail).send(hello);
    expect(sent).toEqual([{ from, ...hello }]);
  }).pipe(Effect.provide([MailLive.pipe(Layer.provide([keep, env])), RuntimeContext.phantom]));
});

it.effect("a mail that couldn't be sent is an error, never silence", () => {
  const refuse = cloudflare(() => Effect.fail(new Cloudflare.Email.SendEmailError({ message: "over the daily limit" })));
  return Effect.gen(function* () {
    const error = yield* Effect.flip((yield* Mail).send(hello));
    expect(error.message).toBe("over the daily limit");
  }).pipe(Effect.provide([MailLive.pipe(Layer.provide([refuse, env])), RuntimeContext.phantom]));
});

it.effect("in dev, a mail really leaves only if SEND_REAL_MAIL is true", () => {
  const isReal = Effect.fn(function* (more: Record<string, string>) {
    let real = false;
    const look = Layer.succeed(Cloudflare.Email.Send, (sender) => {
      real = sender.devRemote === true;
      return Effect.die("unused");
    });
    const all = ConfigProvider.layer(ConfigProvider.fromUnknown({ ...settings, ...more }));
    yield* Effect.exit(Layer.build(MailLive.pipe(Layer.provide([look, all]))));
    return real;
  });
  return Effect.gen(function* () {
    expect(yield* isReal({})).toBe(false);
    expect(yield* isReal({ SEND_REAL_MAIL: "false" })).toBe(false);
    expect(yield* isReal({ SEND_REAL_MAIL: "true" })).toBe(true);
  });
});
