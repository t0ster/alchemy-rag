import * as RpcMiddleware from "effect/rpc/RpcMiddleware";
import * as Schema from "effect/Schema";

/** Nobody is logged in. */
export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", {}) {}

/** A command or view that lists this needs a login. The check itself is in the server package. */
export class Session extends RpcMiddleware.Service<Session>()("Lad2/Session", { error: Unauthorized }) {}
