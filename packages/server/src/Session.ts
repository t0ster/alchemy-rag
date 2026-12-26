import * as Domain from "@alchemy.run/domain";
import { Session, Unauthorized } from "@lad2/domain/Session.middleware";
import { RuntimeContext } from "alchemy";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Auth } from "./Auth.ts";

/** Runs before every command and read that needs a login, and refuses it without one. */
export const SessionLive = Layer.effect(
  Session,
  Effect.gen(function* () {
    const auth = yield* Auth;
    return Effect.fn(function* (effect, { headers }) {
      const loggedIn = yield* auth
        .isLoggedIn(new Headers(Object.entries(headers)))
        .pipe(Effect.provide(RuntimeContext.phantom));
      if (!loggedIn) return yield* new Unauthorized();
      // A live read is checked only when it opens, and can stay open for hours. So it is closed after
      // 5 minutes. The browser opens it again by itself, and is checked again: a login that has ended
      // since then, also in another tab, ends the read.
      yield* Domain.setExpiry((yield* Clock.currentTimeMillis) + 5 * 60 * 1000);
      return yield* effect;
    });
  }),
);
