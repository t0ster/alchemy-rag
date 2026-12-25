import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import { Lad2 } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Effect from "effect/Effect";
import { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";

const Lad2Live = Lad2.layer(Layer.empty).pipe(Layer.provide(DomainCloudflare.layerDurableObjects()));

export default class Lad2Worker extends Cloudflare.Worker<Lad2Worker>()(
  "Lad2Worker",
  {
    main: import.meta.url,
    // Local only: the web Worker forwards /api here over its binding.
    dev: { host: "127.0.0.1", port: 1338, strictPort: true },
  },
  Effect.gen(function* () {
    const api = yield* Lad2Api;
    return {
      fetch: Effect.gen(function* () {
        const request = yield* HttpServerRequest;
        const path = new URL(request.url, "http://localhost").pathname;
        if (path === "/api" || path.startsWith("/api/")) return yield* api.fetch;
        if (path === "/") return HttpServerResponse.text("lad2 is running\n");
        return HttpServerResponse.text("Not Found", { status: 404 });
      }),
    };
  }).pipe(Effect.provide(Lad2Live)),
) {}
