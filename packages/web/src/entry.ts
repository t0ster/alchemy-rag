import * as Domain from "@alchemy.run/domain";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as KeyValueStore from "effect/persistence/KeyValueStore";
import * as Socket from "effect/socket/Socket";
import { Router } from "effect/ui";
import { BrowserHost, BrowserRouter } from "effect/ui/html";
import { App } from "./App.ts";
import { AppRoute } from "./routes.ts";

// Commands go over HTTP; the live count is pushed over a WebSocket.
const Connection = Lad2Api.layerClient.pipe(
  Layer.provide(Domain.protocolWebSocket(`${location.origin}/api`)),
  Layer.provide(Layer.merge(FetchHttpClient.layer, Socket.layerWebSocketConstructorGlobal)),
);

// Kept until the tab is closed, also over a reload.
const TabStorage = KeyValueStore.layerStorage(() => sessionStorage);

BrowserHost.mount(App, Router.props(AppRoute), document.getElementById("app")!).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), Connection, TabStorage]),
  Layer.launch,
  Effect.runFork,
);
