import { SessionEntry, SessionUsage, StopReason } from "@alchemy.run/ai/Session";
import { DocumentNamespace, ReferencedPassage } from "@lad2/domain/Document";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

export const AgentResult = Schema.Struct({
  model: Schema.String,
  namespace: DocumentNamespace,
  promptVersion: Schema.NonEmptyString,
  systemPrompt: Schema.NonEmptyString,
  response: Schema.String,
  entries: Schema.Array(SessionEntry),
  stopReason: Schema.optional(StopReason),
  usage: Schema.optional(SessionUsage),
});

const readQuery = Schema.decodeUnknownEffect(Schema.Struct({ query: Schema.String }));
const readPassages = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Array(ReferencedPassage)));

export const searchesFrom = Effect.fn(function* (entries: ReadonlyArray<SessionEntry>) {
  const searches = [];
  const tools = entries.map(({ item }) => item).filter((item) => item.type === "tool");

  for (const { item } of entries) {
    if (item.type !== "assistant") continue;
    for (const call of item.toolCalls) {
      if (call.name !== "searchDocuments") continue;
      const { query } = yield* readQuery(call.input);
      const result = tools.find((tool) => tool.callId === call.id);
      if (!result) return yield* Effect.fail("Missing search result");
      const passages = result.isError ? [] : yield* readPassages(result.output);
      searches.push({ query, passages, failed: result.isError });
    }
  }

  return searches;
});
