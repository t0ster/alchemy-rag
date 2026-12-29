import * as Cloudflare from "@alchemy.run/cloudflare";
import { defaultDocumentNamespace, DocumentNamespace } from "@lad2/domain/Document";
import * as Config from "effect/Config";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { DocumentIndex } from "./Documents.ts";
import { embeddingModel, makeEmbed } from "./Embeddings.ts";

const reranker = "@cf/baai/bge-reranker-base";

const Passage = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  page: Schema.Int,
  text: Schema.String,
});

export const makeSearchDocuments = Effect.gen(function* () {
  const ai = yield* Cloudflare.Workers.AI();
  const embed = yield* makeEmbed;
  const index = yield* Cloudflare.Vectorize.SearchIndex(DocumentIndex);

  const retrieve = Effect.fn(function* (text: string, namespace: string) {
    const [embeddingTime, [vector]] = yield* Effect.timed(embed([text]));
    const [queryTime, { matches }] = yield* Effect.timed(
      index.query(vector, { topK: 20, returnMetadata: "all", namespace }),
    );

    const candidates = yield* Effect.forEach(matches, ({ id, metadata, score }) =>
      Schema.decodeUnknownEffect(Passage)(metadata).pipe(
        Effect.map(({ id: documentId, title, page, text }) => ({ id, documentId, title, page, text, score })),
      ),
    );

    const top5 = [];
    let latencyMs = Duration.toMillis(queryTime);
    if (candidates.length) {
      const input = {
        query: text,
        contexts: candidates.map(({ text }) => ({ text })),
        top_k: Math.min(5, candidates.length),
      };
      const [time, result] = yield* Effect.timed(ai.run(reranker, input));
      latencyMs += Duration.toMillis(time);

      if (result.response?.length !== input.top_k) return yield* Effect.fail("Unexpected reranker result count");
      for (const { id, score } of result.response) {
        if (id === undefined || score === undefined) return yield* Effect.fail("Incomplete reranker result");
        const passage = candidates[id];
        if (!passage) return yield* Effect.fail("Invalid reranker passage index");
        top5.push({ ...passage, score });
      }
    }

    return {
      embedding: embeddingModel,
      embeddingMs: Duration.toMillis(embeddingTime),
      reranker,
      top5: { latencyMs, matches: top5 },
      top20: { latencyMs: Duration.toMillis(queryTime), matches: candidates },
    };
  });

  const search = Effect.fn(function* (text: string) {
    const namespace = yield* Config.schema(DocumentNamespace, "RAG_NAMESPACE").pipe(Config.withDefault(defaultDocumentNamespace));
    const { top5 } = yield* retrieve(text, namespace);
    return top5.matches.map(({ id, ...passage }) => passage);
  });

  return { search, evaluate: retrieve };
});
