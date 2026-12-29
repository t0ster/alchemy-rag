import * as AI from "@alchemy.run/ai";
import * as Domain from "@alchemy.run/domain";
import { expect, it } from "@effect/vitest";
import { RuntimeContext } from "alchemy";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import { Assistant } from "../src/Assistant.process.ts";
import { ChatId, chatKey } from "../src/Chat/Chat.id.ts";
import { CurrentUser } from "../src/CurrentUser.context.ts";
import { Lad2 } from "../src/Lad2.model.ts";
import { Lad2Api } from "../src/Lad2Api.api.ts";
import { Session } from "../src/Session.middleware.ts";
import { UserId } from "../src/User.id.ts";
import { Handlers } from "./Lad2.ts";

const ann = UserId.make("ann");
const chatId = ChatId.make("8f14e45f-ceea-467a-9575-7b0a3d4f1c2e");

it.live("starts and deletes the assistant session with the chat", () =>
  Effect.gen(function* () {
    // The assistant, played by a script that hands the test what its turn was told.
    const told = yield* Deferred.make<AI.Turn>();
    const AssistantPlayed = AI.scripted(
      Assistant,
      Effect.succeed((turn: AI.Turn) => Deferred.succeed(told, turn).pipe(Effect.as("Mix flour and water."))),
    );
    const World = Layer.merge(
      Lad2.layer(Handlers).pipe(Layer.provide(Domain.InMemory), Layer.provideMerge(AI.MemorySessions(AssistantPlayed))),
      Layer.succeed(Session, (effect) => Effect.provideService(effect, CurrentUser, { userId: ann })),
    );

    yield* Effect.gen(function* () {
      const lad2 = yield* Lad2Api.clientInProcess;
      yield* lad2.StartChat({ chatId, text: "How do I bake bread?" });
      const turn = yield* Deferred.await(told);
      expect(turn.key).toBe(chatKey(ann, chatId));
      expect(turn.text).toBe("How do I bake bread?");

      const assistant = yield* Assistant;
      const session = assistant.get(turn.key);
      expect((yield* session.history()).items.length).toBeGreaterThan(0);
      yield* lad2.DeleteChat({ chatId });
      // The policy runs after the command commits.
      const history = yield* session.history().pipe(
        Effect.repeat({ until: (page) => page.items.length === 0, schedule: Schedule.spaced("10 millis") }),
        Effect.timeout("2 seconds"),
      );
      expect(history.items).toEqual([]);
    }).pipe(Effect.scoped, Effect.provide(World), Effect.provide(RuntimeContext.phantom));
  }),
);
