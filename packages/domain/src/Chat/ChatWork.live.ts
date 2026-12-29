import * as Effect from "effect/Effect";
import { Assistant } from "../Assistant.process.ts";
import { ChatWork } from "./ChatWork.policy.ts";

/**
 * What the policy does. It holds the `Assistant`, so it is apart from the policy's declaration:
 * the page imports the declaration (through the model), never the assistant.
 */
export const ChatWorkLive = ChatWork.toLayer(
  Effect.gen(function* () {
    const assistant = yield* Assistant;
    return ({ source, event }) => {
      if (event._tag === "ChatDeleted") return assistant.delete(source.id).pipe(Effect.orDie);

      // `send` returns once the message is stored: the answer is written later, in the session.
      // A policy can run twice for one event; the fixed requestId makes the message arrive once.
      return assistant.get(source.id).send(event.text, { requestId: "start" }).pipe(Effect.orDie);
    };
  }),
);
