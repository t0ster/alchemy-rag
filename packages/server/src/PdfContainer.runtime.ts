import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";
import { Documents } from "./Documents.ts";
import { chunkPages, extractPages } from "./Pdf.ts";
import { PdfContainer } from "./PdfContainer.ts";

export default PdfContainer.make(
  {
    main: import.meta.url,
    runtime: "bun1.4.0",
    // PDF.js loads its worker and standard fonts relative to the installed package.
    external: ["pdfjs-dist@6.5.438"],
    build: { input: { external: ["pdfjs-dist/legacy/build/pdf.mjs"] } },
  },
  Effect.gen(function* () {
    const bucket = yield* Cloudflare.R2.ReadWriteBucket(Documents);

    return PdfContainer.of({
      extract: Effect.fn(function* (documentId: string, chunksKey: string) {
        const pdf = yield* bucket.get(`${documentId}/original.pdf`);
        if (!pdf) return yield* Effect.fail("Document not found");

        const bytes = yield* pdf.bytes();
        const pages = yield* Effect.tryPromise(() => extractPages(bytes));
        const chunks = yield* Effect.tryPromise(() => chunkPages(pages));

        yield* bucket.put(chunksKey, JSON.stringify(chunks), {
          httpMetadata: { contentType: "application/json" },
        });

        return { chunkCount: chunks.length };
      }, Effect.mapError(String)),
    });
  }).pipe(Effect.provide(Cloudflare.R2.ReadWriteBucketHttp)),
);
