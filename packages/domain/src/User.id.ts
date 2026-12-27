import * as Schema from "effect/Schema";

/** Someone who can log in, by the id the login gives them. */
export const UserId = Schema.String.pipe(Schema.brand("UserId"));
export type UserId = typeof UserId.Type;
