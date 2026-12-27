import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { UserId } from "./User.id.ts";

/**
 * Who is logged in, for a command or view that needs a login. The Session middleware provides it.
 * It has a schema, so it travels with a command to where the command is decided.
 */
export class CurrentUser extends Domain.RequestContext<CurrentUser>()(
  "Lad2/CurrentUser",
  Schema.Struct({ userId: UserId }),
) {}
