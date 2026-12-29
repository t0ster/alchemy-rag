import * as Cloudflare from "@alchemy.run/cloudflare";
import { Assistant } from "@lad2/domain/Assistant.process";
import { defaultDocumentNamespace, DocumentId, DocumentNamespace } from "@lad2/domain/Document";
import * as Workflows from "alchemy/Workflows";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { promptVersion, systemPrompt } from "./Assistant.live.ts";
import { Auth } from "./Auth.ts";
import { Documents } from "./Documents.ts";
import { IngestDocument } from "./IngestDocument.ts";
import { makeSearchDocuments } from "./SearchDocuments.ts";

/** Signed-in readers open PDFs through /api/documents. The ingestion CLI uses its own token. */
export const makeDocumentRoute = Effect.gen(function* () {
  const assistant = yield* Assistant;
  const auth = yield* Auth;
  const token = yield* Config.Redacted("INGEST_TOKEN").pipe(Config.withDefault(Redacted.make("")));
  const bucket = yield* Cloudflare.R2.ReadWriteBucket(Documents);
  const { evaluate } = yield* makeSearchDocuments.pipe(
    Effect.provide([Cloudflare.Workers.AIBinding, Cloudflare.Vectorize.SearchIndexBinding]),
  );
  const ingest = yield* Workflows.RunWorkflow(IngestDocument);

  return Effect.fn(function* (request: HttpServerRequest.HttpServerRequest, url: URL) {
    if (url.pathname.startsWith("/api/documents/")) {
      const id = url.pathname.slice("/api/documents/".length);
      if (request.method !== "GET" || !Schema.is(DocumentId)(id)) return HttpServerResponse.empty({ status: 404 });

      const session = yield* auth.getSession(new Headers(Object.entries(request.headers)));
      if (!session) return HttpServerResponse.empty({ status: 401 });

      const pdf = yield* bucket.get(`${id}/original.pdf`);
      if (!pdf) return HttpServerResponse.empty({ status: 404 });

      return HttpServerResponse.stream(pdf.body, {
        contentType: "application/pdf",
        headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
      });
    }

    const secret = Redacted.value(token);
    if (!secret || request.headers.authorization !== `Bearer ${secret}`) {
      return HttpServerResponse.empty({ status: 401 });
    }

    const id = url.pathname.slice("/documents/".length);
    if (request.method === "GET" && /^[a-f0-9]{32}$/.test(id)) {
      return yield* HttpServerResponse.json(yield* ingest.get(id).status);
    }

    if (request.method === "POST" && id === "agent") {
      const question = yield* request.text;
      if (!question.trim()) return HttpServerResponse.empty({ status: 400 });

      const model = yield* Config.String("LLM_MODEL");
      const namespace = yield* Config.schema(DocumentNamespace, "RAG_NAMESPACE").pipe(Config.withDefault(defaultDocumentNamespace));
      const key = `eval-${crypto.randomUUID()}`;
      const session = assistant.get(key);

      return yield* Effect.gen(function* () {
        const reply = yield* session.prompt(question);
        const entries = [];
        let after: number | undefined;
        do {
          const page = yield* session.history({ after });
          entries.push(...page.items);
          after = page.next;
        } while (after !== undefined);

        const { stopReason, usage } = yield* session.status;
        return yield* HttpServerResponse.json({
          model, namespace, promptVersion, systemPrompt,
          response: reply.text, entries, stopReason, usage,
        });
      }).pipe(Effect.ensuring(assistant.delete(key).pipe(Effect.orDie)));
    }

    const namespace = url.searchParams.get("namespace");
    if (!Schema.is(DocumentNamespace)(namespace)) return HttpServerResponse.empty({ status: 400 });

    if (request.method === "POST" && id === "retrieval") {
      const query = yield* request.text;
      if (!query.trim()) return HttpServerResponse.empty({ status: 400 });

      return yield* HttpServerResponse.json(yield* evaluate(query, namespace));
    }

    const title = url.searchParams.get("title");
    if (request.method !== "PUT" || !Schema.is(DocumentId)(id) || !title) {
      return HttpServerResponse.empty({ status: 400 });
    }

    const { body } = yield* HttpServerRequest.toWeb(request);
    if (!body) return HttpServerResponse.empty({ status: 400 });

    yield* bucket.put(`${id}/original.pdf`, body, { httpMetadata: { contentType: "application/pdf" } });

    const run = yield* ingest.start({ documentId: id, title, namespace });
    return HttpServerResponse.text(run.executionId, { status: 202 });
  }, Effect.orDie);
});
