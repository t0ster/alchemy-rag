import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";
import { PdfContainer } from "./PdfContainer.ts";

export default class DocumentExtractor extends Cloudflare.DurableObject<DocumentExtractor>()(
  "DocumentExtractor",
  Effect.gen(function* () {
    const container = yield* PdfContainer;

    return Effect.succeed({
      extract: Effect.fn(function* (documentId: string, chunksKey: string) {
        yield* container.start({ instance: "basic", enableInternet: true });
        yield* container.setInactivityTimeout(30_000);
        return yield* container.extract(documentId, chunksKey);
      }),
    });
  }),
) {}
