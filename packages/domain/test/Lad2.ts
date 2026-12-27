import * as AI from "@alchemy.run/ai";
import * as Domain from "@alchemy.run/domain";
import { Story } from "@alchemy.run/domain/Story";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Assistant } from "../src/Assistant.process.ts";
import { ChatWorkLive } from "../src/Chat/ChatWork.live.ts";
import { Lad2, Lad2Handlers } from "../src/Lad2.model.ts";

// The model runs its real policies. Tests that don't need a reply give the assistant an empty one.
export const AssistantIdle = AI.MemorySessions(AI.scripted(Assistant, Effect.succeed(() => Effect.succeed(""))));
export const Handlers = Layer.merge(Lad2Handlers, ChatWorkLive);
export const Lad2Test = Lad2.layer(Handlers).pipe(Layer.provide(Domain.InMemory), Layer.provide(AssistantIdle));

export const story = Story.make(Lad2, { layer: Handlers, host: () => AssistantIdle });
