import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { Language as LanguageCode } from "@lad2/texts/Language";
import { textsIn, type Texts } from "@lad2/texts/texts";
import { Effect, Layer, Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Head, type Query, Router, UiSchema } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { Button, ButtonLink } from "#components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "#components/ui/empty";
import { Language, SaveLanguage } from "#language/components/Language";
import { LanguageSwitch } from "#language/components/LanguageSwitch";
import { CounterPage } from "#pages/Counter";
import { LogInPage } from "#pages/LogIn";
import { LogInCodePage } from "#pages/LogInCode";
import { LogInNamePage } from "#pages/LogInName";
import { CurrentUser, type User } from "#session/queries/CurrentUser";
import { authClient, AuthProblem, Reason } from "#session/services/Auth";
import { redirect } from "./redirect.ts";
import { AppRoute } from "./routes.ts";

// The gallery draws every component, so the counter's visitors don't load it.
const Gallery = Component.lazy("Gallery", () => import("#gallery/Gallery").then((module) => module.Gallery));

// Alone, so that a preview loads as little as it can.
const FullSize = Component.lazy("FullSize", () => import("#gallery/FullSize").then((module) => module.FullSize));

const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ChangedUser: {},
  ClickedLogOut: {},
  FailedLogOut: { problem: Reason },
});
type AppMessage = typeof AppMessage.Type;

/** Logs you out, then loads the page again, which starts over with nobody logged in. */
class LogOut extends Command.Service<LogOut>()("lad2/LogOut", {
  args: {},
  error: AuthProblem,
}) {
  static readonly layer = this.toLayer(() =>
    authClient.signOut().pipe(
      Effect.andThen(Effect.sync(() => location.reload())),
      Effect.mapError(() => new AuthProblem({ reason: "NotLoggedOut" })),
    ),
  );
}

const logOut = LogOut.make({}).pipe(
  Command.match({
    onSuccess: () => Component.noop,
    onFailure: ({ reason }) => AppMessage.FailedLogOut({ problem: reason }),
  }),
);

/** `undefined` until the server has said who this is. */
const known = (user: Query.Result<typeof CurrentUser>) => Option.getOrUndefined(AsyncResult.value(user));

/** Opens the page this person should be on, if it's another one. Back then skips the page it replaces. */
const moveOn = (route: AppRoute, user: User | null | undefined) => {
  const page = user === undefined ? undefined : redirect(route, user);
  return page === undefined ? [] : [Router.replace(AppRoute, page).pipe(Command.asNoop)];
};

const AppNoDeps = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute, language: LanguageCode }),
  model: Schema.Struct({ route: AppRoute, logOutProblem: Schema.NullOr(Reason) }),
  message: AppMessage,
  reads: { language: Language },
  queries: { user: { query: CurrentUser, args: () => ({}), onChange: () => AppMessage.ChangedUser() } },
}).make({
  init: ($) => ({ route: $.props.route, logOutProblem: null }),
  update: {
    ChangedRoute: ($, { route }) => $.evolve({ route }).run(...moveOn(route, known($.queries.user))),
    ChangedUser: ($) => $.run(...moveOn($.model.route, known($.queries.user))),
    ClickedLogOut: ($) => $.evolve({ logOutProblem: null }).run(logOut),
    FailedLogOut: ($, { problem }) => $.evolve({ logOutProblem: problem }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ reads }) => [Head.titleTemplate((title) => `${title} · lad2`), HtmlHead.lang(reads.language)],
  view: (h, { logOutProblem, route }) => {
    const t = textsIn(h.reads.language);
    const user = known(h.queries.user);
    // Nothing yet, or on the way to another page: a page that needs a login never shows without one.
    if (user === undefined || redirect(route, user) !== undefined) {
      const failure = user === undefined ? Option.getOrUndefined(AsyncResult.error(h.queries.user)) : undefined;
      return h.div.class("contents").children(failure !== undefined && notice(h, "alert", t(`problems.${failure.reason}`)));
    }
    return h.div.class("contents").children(
      AppRoute.match(route, {
        Counter: ({ search }) => {
          const counterId = CounterId.make(search.counter?.trim() || "main");
          return [
            corner(h, t, { name: user?.name, busy: h.isRunning(LogOut), problem: logOutProblem }),
            CounterPage(h, { key: `counter-${counterId}`, props: { counterId } }),
          ];
        },
        LogIn: ({ search }) => [
          corner(h, t),
          LogInPage(h, { key: "log-in", props: { next: search.next, backFromGoogle: search.error !== undefined } }),
        ],
        LogInCode: ({ search }) => [corner(h, t), LogInCodePage(h, { key: "log-in-code", props: { next: search.next } })],
        LogInName: () =>
          user !== null && [corner(h, t), LogInNamePage(h, { key: "log-in-name", props: { email: user.email } })],
        Gallery: () => gallery(h, "components", null),
        Component: ({ params }) => gallery(h, "components", params.name),
        Blocks: () => gallery(h, "blocks", null),
        Block: ({ params }) => gallery(h, "blocks", params.name),
        BlockFullSize: ({ params }) => fullSize(h, { section: "blocks", ...params }),
        Screens: () => gallery(h, "screens", null),
        Screen: ({ params }) => gallery(h, "screens", params.name),
        ScreenFullSize: ({ params }) => fullSize(h, { section: "screens", ...params }),
        StepFullSize: ({ params }) => fullSize(h, { section: "screens", ...params }),
        AiElements: () => gallery(h, "ai-elements", null),
        AiElement: ({ params }) => gallery(h, "ai-elements", params.name),
        NotFound: () =>
          h.main.key("not-found").class("flex min-h-svh").children(
            Empty(h).children(
              EmptyHeader(h).children(
                EmptyTitle(h).children(t("app.notFound")),
                EmptyDescription(h).children(t("app.nothingHere")),
              ),
              EmptyContent(h).children(ButtonLink(h).attr("href", AppRoute.Counter.href()).children(t("app.toCounter"))),
            ),
          ),
      }),
    );
  },
});

/** The app, with the language the visitor starts in and the services it needs. */
export const App = Component.provide(AppNoDeps, [
  { provider: Language, props: (props) => ({ initial: props.language }) },
  Layer.mergeAll(CurrentUser.layer, LogOut.layer, SaveLanguage.layer),
]);

/** The language switch, and for someone logged in their name and the way out, in the corner of the page. */
const corner = (
  h: Html.H<AppMessage>,
  t: Texts,
  account?: { readonly name: string | undefined; readonly busy: boolean; readonly problem: Reason | null },
) =>
  // Never wider than the page, so a long name doesn't push the button off a phone's screen.
  h.header.key("corner").class("absolute top-0 right-0 flex max-w-full items-center gap-3 p-4 text-sm text-muted-foreground").children(
    account !== undefined &&
      account.problem !== null &&
      h.span.attr("role", "alert").class("text-destructive").children(t(`problems.${account.problem}`)),
    LanguageSwitch(h, {}),
    account !== undefined && [
      h.span.class("max-w-48 truncate").children(account.name),
      Button(h, { variant: "outline", size: "sm", disabled: account.busy, onPress: AppMessage.ClickedLogOut() }).children(t("app.logOut")),
    ],
  );

// One key for every gallery page keeps the menu's filter and scroll.
const gallery = <M>(h: Html.H<M>, section: "screens" | "blocks" | "components" | "ai-elements", name: string | null) =>
  Gallery(h, { key: "gallery", props: { section, name }, fallback: (result) => loading(h, result._tag) });

const fullSize = <M>(
  h: Html.H<M>,
  props: { readonly section: "screens" | "blocks"; readonly name: string; readonly step?: string; readonly state: string },
) => FullSize(h, { key: Object.values(props).join("/"), props, fallback: (result) => loading(h, result._tag) });

const loading = <M>(h: Html.H<M>, state: string) =>
  notice(h, "status", state === "Failure" ? "Couldn't load the components. Reload to try again." : "Loading…");

/** One line of text, in place of a page. */
const notice = <M>(h: Html.H<M>, role: "status" | "alert", text: string) =>
  h.p.attr("role", role).class("flex min-h-svh items-center justify-center text-sm text-muted-foreground").children(text);
