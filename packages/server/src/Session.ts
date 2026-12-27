import * as Domain from "@alchemy.run/domain";
import { CurrentUser } from "@lad2/domain/CurrentUser.context";
import { Session, Unauthorized } from "@lad2/domain/Session.middleware";
import { UserId } from "@lad2/domain/User.id";
import { RuntimeContext } from "alchemy";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Auth } from "./Auth.ts";

/** Runs before every command and read that needs a login: refuses it without one, and tells it who is logged in. */
export const SessionLive = Layer.effect(
  Session,
  Effect.gen(function* () {
    const auth = yield* Auth;
    return Effect.fn(function* (effect, { headers }) {
      const session = yield* auth
        .getSession(new Headers(Object.entries(headers)))
        .pipe(Effect.orDie, Effect.provide(RuntimeContext.phantom));
      if (session === null) return yield* new Unauthorized();
      // A live read is checked only when it opens, and can stay open for hours. So it is closed after
      // 5 minutes. The browser opens it again by itself, and is checked again: a login that has ended
      // since then, also in another tab, ends the read.
      yield* Domain.setExpiry((yield* Clock.currentTimeMillis) + 5 * 60 * 1000);
      return yield* Effect.provideService(effect, CurrentUser, { userId: UserId.make(session.user.id) });
    });
  }),
);
