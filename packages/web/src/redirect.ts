import { Option } from "effect";
import { AppRoute } from "#routes";
import type { User } from "#session/queries/CurrentUser";

/**
 * The page to open instead of this one, if any. This is the only place that decides who may be where:
 * without a login you can only be on the login pages, without a name only on the page that asks for it,
 * and once you have both, the login pages send you on to the page you came for.
 */
export const redirect = (route: AppRoute, user: User | null): AppRoute | undefined => {
  const loggingIn = route._tag === "LogIn" || route._tag === "LogInCode" || route._tag === "LogInName";
  const here = AppRoute.print(route);
  const next = loggingIn ? route.search.next : here === "/" ? undefined : here;

  if (user === null) return loggingIn && route._tag !== "LogInName" ? undefined : AppRoute.LogIn({ search: { next } });
  if (user.name === "") return route._tag === "LogInName" ? undefined : AppRoute.LogInName({ search: { next } });
  return loggingIn ? pageAt(next) : undefined;
};

/** Our own page at this address. Anyone can put anything in a link, so any other address gives the counter. */
const pageAt = (address = "/") =>
  AppRoute.parse(address).pipe(
    Option.filter(({ _tag }) => _tag !== "NotFound"),
    Option.getOrElse(() => AppRoute.Counter()),
  );
