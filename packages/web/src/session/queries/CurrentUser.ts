import { Effect, Schema } from "effect";
import { Query } from "effect/ui";
import { authClient, AuthProblem } from "../services/Auth.ts";

const User = Schema.Struct({ id: Schema.String, email: Schema.String, name: Schema.String });
export type User = typeof User.Type;

/** Who is logged in, if anyone. A login and a new name `invalidates` this, so that the server is asked again. */
export class CurrentUser extends Query.Service<CurrentUser>()("lad2/CurrentUser", {
  success: Schema.NullOr(User),
  error: AuthProblem,
  staleTime: "1 minute",
}) {
  static readonly layer = this.toLayer(() =>
    authClient.getSession().pipe(
      Effect.map((session) => session?.user ?? null),
      Effect.mapError(() => new AuthProblem({ reason: "ServerUnreachable" })),
    ),
  );
}
