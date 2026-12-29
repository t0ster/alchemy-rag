import * as AI from "@alchemy.run/ai";
import * as Cloudflare from "@alchemy.run/cloudflare";
import { ReferencedPassage } from "@lad2/domain/Document";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Citations } from "./Citations.state.ts";
import { makeSearchDocuments } from "./SearchDocuments.ts";

class SearchFailed extends Schema.TaggedError<SearchFailed>()("SearchFailed", {}) {}

export class SearchDocuments extends AI.Tool<SearchDocuments>()("searchDocuments", {
  description: "Find passages in the shared PDF library relevant to a question.",
  parameters: Schema.Struct({ query: Schema.String }),
  success: Schema.Array(ReferencedPassage),
  failure: SearchFailed,
}) {}

export const SearchDocumentsLive = SearchDocuments.make(
  Effect.gen(function* () {
    const { search } = yield* makeSearchDocuments;

    return Effect.fn(function* ({ query }) {
      const passages = yield* search(query);
      const keys = passages.map(({ documentId, page }) => `${documentId}:${page}`);
      // Insertion order keeps the same number for a page across searches.
      const pages = yield* Citations.update((previous) => [...new Set([...previous, ...keys])]);

      return passages.map((passage, i) => ({ ...passage, reference: pages.indexOf(keys[i]) + 1 }));
    }, Effect.mapError(() => new SearchFailed()));
  }),
).pipe(Layer.provide([Cloudflare.Workers.AIBinding, Cloudflare.Vectorize.SearchIndexBinding]));
