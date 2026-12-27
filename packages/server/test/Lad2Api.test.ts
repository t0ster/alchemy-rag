import { expect, it } from "@effect/vitest";
import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { CurrentUser } from "@lad2/domain/CurrentUser.context";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session } from "@lad2/domain/Session.middleware";
import { UserId } from "@lad2/domain/User.id";
import { Lad2Test } from "@lad2/domain/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

// Lets everyone in, as the user an `x-user` header names, or as Ann: what happens without a login is
// tested in Auth.test.ts.
const World = Layer.merge(
  Lad2Test,
  Layer.succeed(Session, (effect, { headers }) =>
    Effect.provideService(effect, CurrentUser, { userId: UserId.make(headers["x-user"] ?? "ann") }),
  ),
);
const asBob = { headers: { "x-user": "bob" } };

it.live("a client counts, and reads its own write", () =>
  Effect.gen(function* () {
    const lad2 = yield* Lad2Api.clientInProcess;
    const counterId = CounterId.make("c-1");
    const receipt = yield* lad2.IncrementCounter({ counterId });
    expect(receipt.reply.count).toBe(1);
    const total = yield* lad2.CounterTotal.get(counterId, { atLeast: { stream: receipt.stream, version: receipt.version } });
    expect(total?.count).toBe(1);
  }).pipe(Effect.scoped, Effect.provide(World)),
);

it.live("only you can read your chats", () =>
  Effect.gen(function* () {
    const lad2 = yield* Lad2Api.clientInProcess;
    const ann = UserId.make("ann");
    const chatId = ChatId.make("8f14e45f-ceea-467a-9575-7b0a3d4f1c2e");
    const receipt = yield* lad2.StartChat({ chatId, text: "How do I bake bread?" });
    const mine = yield* lad2.Chats.get(ann, { atLeast: { stream: receipt.stream, version: receipt.version } });
    expect(mine?.chats).toEqual([{ chatId, title: "How do I bake bread?" }]);
    const refused = yield* lad2.Chats.get(ann, asBob).pipe(Effect.flip);
    expect(refused._tag).toBe("NotYourChats");
  }).pipe(Effect.scoped, Effect.provide(World)),
);
