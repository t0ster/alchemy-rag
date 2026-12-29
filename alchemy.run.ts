import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import { DocumentIndex, Documents } from "@lad2/server/Documents";
import Lad2Worker from "@lad2/server/Lad2Worker";
import PdfContainerLive from "@lad2/server/PdfContainer.runtime";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export default Alchemy.Stack(
  "Lad2",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), DomainCloudflare.providers()),
    state: Alchemy.localState(),
  },
  Effect.gen(function* () {
    yield* Documents;
    yield* DocumentIndex;

    const api = yield* Lad2Worker;
    // StaticSite, not Website.EffectUI: this dev server is public, and EffectUI's
    // dev mode is Vite's own server, which would publish the source files.
    const app = yield* Cloudflare.Website.StaticSite("Lad2App", {
      cwd: "packages/web",
      command: "bun run build",
      outdir: "dist",
      main: "packages/web/src/worker.ts",
      env: { API: api },
      assets: {
        runWorkerFirst: ["/api", "/api/*"],
        notFoundHandling: "single-page-application",
      },
      memo: { include: ["**/*", "../domain/src/**", "../texts/src/**"], lockfile: true },
      dev: { host: process.env.DEV_HOST || "localhost", strictPort: true },
    });
    return { url: app.url.as<string>(), api: api.url.as<string>() };
  }).pipe(Effect.provide(PdfContainerLive)),
);
