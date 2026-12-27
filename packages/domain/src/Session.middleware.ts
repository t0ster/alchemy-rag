import * as RpcMiddleware from "effect/rpc/RpcMiddleware";
import * as Schema from "effect/Schema";
import type { CurrentUser } from "./CurrentUser.context.ts";

/** Nobody is logged in. */
export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", {}) {}

/**
 * A command or view that lists this needs a login, and is told who is logged in: `CurrentUser`.
 * The check itself is in the server package.
 */
export class Session extends RpcMiddleware.Service<Session, { provides: CurrentUser }>()("Lad2/Session", {
  error: Unauthorized,
}) {}
