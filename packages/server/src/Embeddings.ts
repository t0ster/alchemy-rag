import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";

export const embeddingModel = "@cf/baai/bge-m3";

export const makeEmbed = Effect.gen(function* () {
  const ai = yield* Cloudflare.Workers.AI();

  return Effect.fn(function* (text: string[]) {
    const result = yield* ai.run(embeddingModel, { text });
    const vectors = "data" in result && result.data;
    if (!vectors || vectors.length !== text.length || vectors.some((vector) => vector.length !== 1024)) {
      return yield* Effect.fail("Expected one 1024-dimensional embedding per input");
    }
    return vectors;
  });
});
