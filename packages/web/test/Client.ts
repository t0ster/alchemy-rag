import { CurrentUser } from "@lad2/domain/CurrentUser.context";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session } from "@lad2/domain/Session.middleware";
import { Lad2Test } from "@lad2/domain/testing";
import { UserId } from "@lad2/domain/User.id";
import { Effect, Layer } from "effect";

// Let everyone in as Ann. The server tests cover login.
export const Client = Lad2Api.layerClientInProcess.pipe(
  Layer.provide(Lad2Test),
  Layer.provide(Layer.succeed(Session, (effect) => Effect.provideService(effect, CurrentUser, { userId: UserId.make("ann") }))),
);
