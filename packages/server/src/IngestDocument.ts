import * as Cloudflare from "@alchemy.run/cloudflare";
import { DocumentNamespace } from "@lad2/domain/Document";
import * as Workflows from "alchemy/Workflows";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Activity, Workflow } from "effect/workflow";
import DocumentExtractor from "./DocumentExtractor.ts";
import { DocumentIndex, Documents } from "./Documents.ts";
import { makeEmbed } from "./Embeddings.ts";

const batchSize = 25;
const Chunks = Schema.Array(Schema.Struct({ page: Schema.Int, text: Schema.String }));
const Summary = Schema.Struct({ chunkCount: Schema.Int });

export const IngestDocument = Workflow.make("IngestDocument", {
  payload: {
    documentId: Schema.NonEmptyString,
    title: Schema.NonEmptyString,
    namespace: DocumentNamespace,
  },
  success: Summary,
  error: Schema.String,
  idempotencyKey: ({ namespace, documentId }) => `${namespace}:${documentId}`,
});

export const IngestDocumentLive = Workflows.layer(
  IngestDocument,
  Effect.gen(function* () {
    const extractors = yield* DocumentExtractor;
    const bucket = yield* Cloudflare.R2.ReadBucket(Documents);
    const index = yield* Cloudflare.Vectorize.SearchIndex(DocumentIndex);
    const embed = yield* makeEmbed;

    return Effect.fn(function* ({ documentId, title, namespace }) {
      const chunksKey = `${documentId}/${namespace}/chunks.json`;

      const summary = yield* Activity.make({
        name: "extract",
        success: Summary,
        execute: extractors.getByName("default").extract(documentId, chunksKey).pipe(Effect.orDie),
      });

      if (!summary.chunkCount) return yield* Effect.fail("No extractable text");

      // Read inside the first unfinished activity so chunks stay out of checkpoints.
      const readChunks = yield* Effect.gen(function* () {
        const file = yield* bucket.get(chunksKey);
        if (!file) return yield* Effect.die("Missing chunks.json");
        const chunks = yield* Schema.decodeUnknownEffect(Chunks)(yield* file.json());
        if (chunks.length !== summary.chunkCount) return yield* Effect.die("Chunk count mismatch");
        return chunks;
      }).pipe(Effect.cachedWithTTL((exit) => Exit.isSuccess(exit) ? "Infinity" : 0));

      for (let offset = 0; offset < summary.chunkCount; offset += batchSize) {
        yield* Activity.make({
          name: `index-${offset}`,
          execute: Effect.gen(function* () {
            const batch = (yield* readChunks).slice(offset, offset + batchSize);
            const vectors = yield* embed(batch.map(({ text }) => text));

            // Replaying a batch overwrites the same vector IDs.
            yield* index.upsert(batch.map((chunk, i) => ({
              id: `${namespace}:${documentId}:${offset + i}`,
              namespace,
              values: vectors[i],
              metadata: { id: documentId, title, ...chunk },
            })));
          }).pipe(Effect.orDie),
        });
      }

      return summary;
    });
  }),
).pipe(Layer.provide([
  Cloudflare.R2.ReadBucketBinding,
  Cloudflare.Vectorize.SearchIndexBinding,
  Cloudflare.Workers.AIBinding,
]));
