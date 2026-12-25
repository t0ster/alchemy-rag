import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { Schema } from "effect";
import { Component, Head, Router, UiSchema } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { ButtonLink } from "./components/ui/button.ts";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "./components/ui/empty.ts";
import { CounterPage } from "./CounterPage.ts";
import { AppRoute } from "./routes.ts";

// The gallery draws every component, so the counter's visitors don't load it.
const Gallery = Component.lazy("Gallery", () => import("./gallery/Gallery.ts").then((module) => module.Gallery));

// Alone, so that a preview loads as little as it can.
const BlockView = Component.lazy("BlockView", () => import("./gallery/BlockView.ts").then((module) => module.BlockView));

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route }),
  update: { ChangedRoute: (_, { route }) => ({ route }) },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: () => [Head.titleTemplate((title) => `${title} · lad2`), HtmlHead.lang("en")],
  view: (h, { route }) =>
    h.div.class("contents").children(
      AppRoute.match(route, {
        Counter: ({ search }) => {
          const counterId = CounterId.make(search.counter?.trim() || "main");
          return CounterPage(h, { key: `counter-${counterId}`, props: { counterId } });
        },
        Gallery: () => gallery(h, "components", null),
        Component: ({ params }) => gallery(h, "components", params.name),
        Blocks: () => gallery(h, "blocks", null),
        Block: ({ params }) => gallery(h, "blocks", params.name),
        View: ({ params }) =>
          BlockView(h, { key: `view-${params.name}-${params.state}`, props: params, fallback: (result) => loading(h, result._tag) }),
        AiElements: () => gallery(h, "ai-elements", null),
        AiElement: ({ params }) => gallery(h, "ai-elements", params.name),
        NotFound: () =>
          h.main.key("not-found").class("flex min-h-svh").children(
            Empty(h).children(
              EmptyHeader(h).children(
                EmptyTitle(h).children("Page not found"),
                EmptyDescription(h).children("There is nothing at this address."),
              ),
              EmptyContent(h).children(ButtonLink(h).attr("href", AppRoute.Counter.href()).children("Go to the counter")),
            ),
          ),
      }),
    ),
});

// One key for every gallery page keeps the menu's filter and scroll.
const gallery = <M>(h: Html.H<M>, section: "blocks" | "components" | "ai-elements", name: string | null) =>
  Gallery(h, { key: "gallery", props: { section, name }, fallback: (result) => loading(h, result._tag) });

const loading = <M>(h: Html.H<M>, state: string) =>
  h.p
    .attr("role", "status")
    .class("flex min-h-svh items-center justify-center text-sm text-muted-foreground")
    .children(state === "Failure" ? "Couldn't load the components. Reload to try again." : "Loading…");
