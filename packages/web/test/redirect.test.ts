import { expect, it } from "@effect/vitest";
import { Option } from "effect";
import { redirect } from "#redirect";
import { AppRoute } from "#routes";

const nobody = null;
const nameless = { id: "ann", email: "ann@example.com", name: "" };
const ann = { id: "ann", email: "ann@example.com", name: "Ann Lee" };

it.each([
  // Without a login: the login pages, and nothing else.
  { who: nobody, at: "/chat", goesTo: "/login?next=%2Fchat" },
  { who: nobody, at: "/", goesTo: "/login" },
  { who: nobody, at: "/?counter=tea", goesTo: "/login?next=%2F%3Fcounter%3Dtea" },
  { who: nobody, at: "/ui/button", goesTo: "/login?next=%2Fui%2Fbutton" },
  { who: nobody, at: "/login", goesTo: undefined },
  { who: nobody, at: "/login/code", goesTo: undefined },
  { who: nobody, at: "/login/name?next=%2Fui", goesTo: "/login?next=%2Fui" },
  // Without a name: the page that asks for it.
  { who: nameless, at: "/", goesTo: "/login/name" },
  { who: nameless, at: "/login/code?next=%2Fui", goesTo: "/login/name?next=%2Fui" },
  { who: nameless, at: "/login/name", goesTo: undefined },
  // With both: everything but the login pages, which lead to the page you came for.
  { who: ann, at: "/ui/button", goesTo: undefined },
  { who: ann, at: "/login?next=%2Fchat", goesTo: "/chat" },
  { who: ann, at: "/login", goesTo: "/" },
  { who: ann, at: "/login/name?next=%2Fui%2Fbutton", goesTo: "/ui/button" },
  // That page is always one of ours.
  { who: ann, at: "/login?next=https%3A%2F%2Fevil.example%2Fui", goesTo: "/" },
  { who: ann, at: "/login?next=%2F%2Fevil.example%2Fui", goesTo: "/" },
])("$who.name at $at goes to $goesTo", ({ at, goesTo, who }) => {
  const page = redirect(Option.getOrThrow(AppRoute.parse(at)), who);
  expect(page && AppRoute.print(page)).toBe(goesTo);
});
