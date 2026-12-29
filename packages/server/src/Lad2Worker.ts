import * as AI from "@alchemy.run/ai";
import * as AICloudflare from "@alchemy.run/ai/Cloudflare";
import { CloudflareD1 } from "@alchemy.run/better-auth/CloudflareD1";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import * as Pi from "@alchemy.run/pi";
import * as PiCloudflare from "@alchemy.run/pi/Cloudflare";
import { ChatWorkLive } from "@lad2/domain/Chat/ChatWork.live";
import { Lad2, Lad2Handlers } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Effect from "effect/Effect";
import { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import { AssistantLive } from "./Assistant.live.ts";
import { Auth } from "./Auth.ts";
import { makeChatRoute } from "./ChatRoute.ts";
import { makeDocumentRoute } from "./DocumentRoute.ts";
import { IngestDocumentLive } from "./IngestDocument.ts";
import { MailLive } from "./Mail.ts";
import { Smart, SmartLive } from "./Models.ts";
import { SearchDocumentsLive } from "./SearchDocuments.tool.ts";
import { SessionLive } from "./Session.ts";

/** How the assistant runs: Pi's agent loop, on `Smart`, keeping its conversation in its object's SQLite. */
const Harness = Layer.mergeAll(Pi.HarnessLive, AI.DefaultModel(Smart)).pipe(
  Layer.provide(Layer.mergeAll(PiCloudflare.DurableObjectStorage, SmartLive)),
);

/** Each chat's conversation in a Durable Object of its own, named after the chat's key. */
const AssistantSessions = AICloudflare.DurableObjectSessions(
  AssistantLive.pipe(Layer.provide([Harness, SearchDocumentsLive])),
);

// The model's policy hands each new chat to the assistant, so the model is given it.
const Lad2Live = Lad2.layer(Layer.merge(Lad2Handlers, ChatWorkLive)).pipe(
  Layer.provide(DomainCloudflare.layerDurableObjects()),
  Layer.provideMerge(AssistantSessions),
);

/** Users and sessions. */
const AuthDb = Cloudflare.D1.Database("AuthDb");

const AuthLive = Auth.layer().pipe(
  Layer.provide([CloudflareD1(AuthDb), MailLive.pipe(Layer.provide(Cloudflare.Email.SendBinding))]),
);

export default class Lad2Worker extends Cloudflare.Worker<Lad2Worker>()(
  "Lad2Worker",
  {
    main: import.meta.url,
    // Local only: the web Worker forwards /api here over its binding.
    dev: { host: "127.0.0.1", port: 1338, strictPort: true },
  },
  Effect.gen(function* () {
    const auth = yield* Auth;
    const api = yield* Lad2Api;
    const chat = yield* makeChatRoute;
    const document = yield* makeDocumentRoute;
    const chatPrefix = "/api/chats/";

    return {
      fetch: Effect.gen(function* () {
        const request = yield* HttpServerRequest;
        const url = new URL(request.url, "http://localhost");
        const path = url.pathname;

        if (path.startsWith("/documents/") || path.startsWith("/api/documents/")) return yield* document(request, url);
        if (path.startsWith("/api/auth/")) return yield* auth.fetch;
        if (path.startsWith(chatPrefix)) return yield* chat(request, path.slice(chatPrefix.length));
        if (path === "/api" || path.startsWith("/api/")) return yield* api.fetch;
        if (path === "/") return HttpServerResponse.text("lad2 is running\n");
        return HttpServerResponse.text("Not Found", { status: 404 });
      }),
    };
  }).pipe(Effect.provide(Layer.mergeAll(
    Lad2Live,
    Cloudflare.R2.ReadWriteBucketBinding,
    SessionLive.pipe(Layer.provideMerge(AuthLive)),
    IngestDocumentLive.pipe(Layer.provideMerge(Cloudflare.Workflows.NativeEngine)),
  ))),
) {}
