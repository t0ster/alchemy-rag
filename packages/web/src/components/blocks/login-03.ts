import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";
import { Icon } from "../../lib/ui.ts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card.ts";
import { Field, FieldGroup } from "../ui/field.ts";
import {
  EmailField, LoginButton, type LoginControl, OrContinueWith, PasswordField, ProviderButton, SignUpLink, Terms,
} from "./login.ts";
import { link } from "./nav.ts";

/** A login page with a muted background color. */
export const Login03 = <M>(
  h: Html.H<M>,
  options: { readonly login: LoginControl<M>; readonly logo: IconNode; readonly company: string },
) => {
  const { login } = options;
  return h.div.class("flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10").children(
    h.div.class("flex w-full max-w-sm flex-col gap-6").children(
      link(h).class("flex items-center gap-2 self-center font-medium").children(
        h.div.class("flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground").children(Icon(h, options.logo, { class: "size-4" })),
        options.company,
      ),
      h.div.class("flex flex-col gap-6").children(
        Card(h).children(
          CardHeader(h, { class: "text-center" }).children(
            CardTitle(h, { class: "text-xl" }).children("Welcome back"),
            CardDescription(h).children("Login with your Apple or Google account"),
          ),
          CardContent(h).children(
            h.form.on("submit", login.onSubmit).children(
              FieldGroup(h).children(
                Field(h).children(ProviderButton(h, login, { provider: "Apple" }), ProviderButton(h, login, { provider: "Google" })),
                OrContinueWith(h),
                EmailField(h, login),
                PasswordField(h, login, { linkClass: "underline-offset-4" }),
                Field(h).children(LoginButton(h, login), SignUpLink(h)),
              ),
            ),
          ),
        ),
        Terms(h),
      ),
    ),
  );
};
