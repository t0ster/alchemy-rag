import * as AI from "@alchemy.run/ai";
import * as Schema from "effect/Schema";

// Each page keeps its one-based position for the lifetime of the chat.
export class Citations extends AI.ThreadState("citations", {
  schema: Schema.Array(Schema.String),
  initial: [],
}) {}
