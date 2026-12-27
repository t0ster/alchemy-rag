import * as Domain from "@alchemy.run/domain";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { pickLanguage } from "@lad2/texts/Language";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as KeyValueStore from "effect/persistence/KeyValueStore";
import * as Socket from "effect/socket/Socket";
import { Router } from "effect/ui";
import { BrowserHost, BrowserRouter } from "effect/ui/html";
import { App } from "./App.ts";
import { AppRoute } from "./routes.ts";

// Commands go over HTTP; views such as the count and the chat list update over WebSockets.
const Connection = Lad2Api.layerClient.pipe(
  Layer.provide(Domain.protocolWebSocket(`${location.origin}/api`)),
  Layer.provide(Layer.merge(FetchHttpClient.layer, Socket.layerWebSocketConstructorGlobal)),
);

// Kept until the tab is closed, also over a reload.
const TabStorage = KeyValueStore.layerStorage(() => sessionStorage);

// The language the visitor chose before, or else the one their browser asks for.
const props = Effect.map(Router.props(AppRoute), ({ route }) => ({
  route,
  language: pickLanguage(document.cookie, navigator.languages),
}));

BrowserHost.mount(App, props, document.getElementById("app")!).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), Connection, TabStorage]),
  Layer.launch,
  Effect.runFork,
);
