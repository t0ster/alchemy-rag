import { expect, it } from "@effect/vitest";
import { Lad2Api } from "../src/Lad2Api.api.ts";
import { Session } from "../src/Session.middleware.ts";

// Each command and view has to ask for the login itself. This fails if a new one doesn't.
it("everything in the Api needs a login", () => {
  for (const served of Lad2Api.serves) {
    const { middleware } = served.kind === "View" ? served.definition : served;
    expect(middleware).toContain(Session);
  }
});
