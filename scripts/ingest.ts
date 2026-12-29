import { BunRuntime, BunServices } from "@effect/platform-bun";
import { defaultDocumentNamespace, DocumentId, DocumentNamespace } from "@lad2/domain/Document";
import { localState } from "alchemy";
import { Argument, Command, Flag } from "effect/cli";
import * as Console from "effect/Console";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import { FileSystem } from "effect/FileSystem";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { parse } from "node:path";
import { defaultStage, documentsClient } from "./DocumentsClient.ts";

const Corpus = Schema.NonEmptyArray(Schema.Struct({
  path: Schema.NonEmptyString,
  documentId: DocumentId,
  url: Schema.URLFromString.check(Schema.makeFilter((url) => url.protocol === "https:" || "Expected an HTTPS URL")),
}));

const Status = Schema.Struct({
  _tag: Schema.String,
  result: Schema.optional(Schema.Struct({ chunkCount: Schema.Int })),
  error: Schema.optional(Schema.String),
});

const ingest = Command.make(
  "ingest",
  {
    pdf: Argument.File("pdf", { mustExist: true }).pipe(Argument.optional),
    corpus: Flag.FileSchema("corpus", Corpus, { format: "json" }).pipe(
      Flag.withDescription("Download and verify PDFs from a corpus manifest."),
      Flag.optional,
    ),
    concurrency: Flag.Int("concurrency").pipe(
      Flag.withSchema(Schema.Int.check(Schema.isGreaterThan(0))),
      Flag.withDescription("Maximum corpus documents to ingest at once."),
      Flag.withDefault(1),
    ),
    namespace: Flag.String("namespace").pipe(
      Flag.withDescription("Vectorize namespace for this ingestion."),
      Flag.withSchema(DocumentNamespace),
      Flag.withDefault(defaultDocumentNamespace),
    ),
    stage: Flag.String("stage").pipe(
      Flag.withDescription("Alchemy stage. Defaults to ALCHEMY_STAGE or dev_<user>."),
      Flag.withDefault(defaultStage),
      Flag.withSchema(Schema.String.check(Schema.isPattern(/^[a-z0-9][a-z0-9_-]*$/i))),
    ),
  },
  Effect.fn(function* ({ pdf, corpus, concurrency, stage, namespace }) {
    if (pdf._tag === "Some" && corpus._tag === "Some") {
      return yield* Effect.fail("Provide either a PDF or --corpus <manifest.json>");
    }

    const { url, client } = yield* documentsClient(stage);

    const upload = Effect.fn(function* (pdf: string, title: string, expectedId?: string) {
      const file = Bun.file(pdf);
      if ((yield* Effect.promise(() => file.slice(0, 5).text())) !== "%PDF-") {
        return yield* Effect.fail("Expected a PDF file");
      }

      // Base64url leaves room for the chunk number in Vectorize IDs.
      const hash = new Bun.CryptoHasher("sha256");
      yield* Effect.promise(async () => {
        for await (const bytes of file.stream()) hash.update(bytes);
      });

      const id = hash.digest("base64url");
      if (expectedId && id !== expectedId) return yield* Effect.fail(`Hash mismatch for ${title}: got ${id}`);

      // Passing the Bun file keeps the length known so R2 can stream the upload.
      const request = HttpClientRequest.put(`${url}/${id}`).pipe(
        HttpClientRequest.setUrlParams({ title, namespace }),
        HttpClientRequest.setBody(HttpBody.raw(file, { contentType: "application/pdf", contentLength: file.size })),
      );
      const executionId = yield* (yield* client.execute(request)).text;
      yield* Console.log(`Ingesting ${title} (${executionId})`);

      const status = yield* client.get(`${url}/${executionId}`).pipe(
        Effect.flatMap(HttpClientResponse.schemaBodyJson(Status)),
        Effect.repeat({
          while: (s) => s._tag === "Running" || s._tag === "NotStarted",
          schedule: Schedule.spaced("2 seconds"),
        }),
      );
      if (!status.result) return yield* Effect.fail(status.error ?? status._tag);

      return status.result.chunkCount;
    });

    if (pdf._tag === "Some") {
      const count = yield* upload(pdf.value, parse(pdf.value).name);
      return yield* Console.log(`Indexed ${count} chunks`);
    }

    if (corpus._tag === "None") return yield* Effect.fail("Expected a PDF or --corpus <manifest.json>");
    const documents = corpus.value;
    const fs = yield* FileSystem;
    const download = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);

    const [elapsed, results] = yield* Effect.forEach(documents, Effect.fn(function* (document, index) {
      const title = parse(document.path).name;
      const label = `[${index + 1}/${documents.length}] ${title}`;
      yield* Console.log(`Downloading ${label}`);
      const file = yield* fs.makeTempFileScoped({ suffix: ".pdf" });
      const response = yield* download.get(document.url);
      yield* Stream.run(response.stream, fs.sink(file));
      const chunks = yield* upload(file, title, document.documentId);
      yield* Console.log(`${label} · ${chunks} chunks`);
      return chunks;
    }, Effect.scoped, Effect.result), { concurrency }).pipe(Effect.timed);

    let chunks = 0;
    let failed = 0;
    for (const [index, result] of results.entries()) {
      if (result._tag === "Success") chunks += result.success;
      else {
        failed++;
        yield* Console.error(documents[index].path, result.failure);
      }
    }

    yield* Console.log(`Completed ${documents.length - failed}/${documents.length} · ${chunks} chunks · ${Duration.format(elapsed)}`);
    if (failed) return yield* Effect.fail(`${failed} documents failed`);
  }),
);

ingest.pipe(
  Command.run({ version: "1.0.0" }),
  Effect.provide(localState()),
  Effect.provide([BunServices.layer, FetchHttpClient.layer]),
  BunRuntime.runMain,
);
