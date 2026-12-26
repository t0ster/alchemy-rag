import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import Lad2Worker from "@lad2/server/Lad2Worker";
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
      // 10.0.2.1 is the coolify network gateway: only coolify-proxy and this host reach it.
      dev: { host: "10.0.2.1", port: 1337, strictPort: true },
    });
    return { url: app.url.as<string>(), api: api.url.as<string>() };
  }),
);
