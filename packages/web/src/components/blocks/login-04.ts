import type { Html } from "effect/ui/html";
import { Card, CardContent } from "../ui/card.ts";
import { Field, FieldGroup } from "../ui/field.ts";
import {
  EmailField, LoginButton, type LoginControl, OrContinueWith, PasswordField, ProviderButton, SignUpLink, Terms,
} from "./login.ts";

/** A login page with form and image. */
export const Login04 = <M>(
  h: Html.H<M>,
  options: { readonly login: LoginControl<M>; readonly company: string; readonly image: string },
) => {
  const { login } = options;
  return h.div.class("flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10").children(
    h.div.class("w-full max-w-sm md:max-w-4xl").children(
      h.div.class("flex flex-col gap-6").children(
        Card(h, { class: "overflow-hidden p-0" }).children(
          CardContent(h, { class: "grid p-0 md:grid-cols-2" }).children(
            h.form.class("p-6 md:p-8").on("submit", login.onSubmit).children(
              FieldGroup(h).children(
                h.div.class("flex flex-col items-center gap-2 text-center").children(
                  h.h1.class("text-2xl font-bold").children("Welcome back"),
                  h.p.class("text-balance text-muted-foreground").children(`Login to your ${options.company} account`),
                ),
                EmailField(h, login),
                PasswordField(h, login, { linkClass: "underline-offset-2" }),
                Field(h).children(LoginButton(h, login)),
                OrContinueWith(h),
                Field(h, { class: "grid grid-cols-3 gap-4" }).children(
                  (["Apple", "Google", "Meta"] as const).map((provider) => ProviderButton(h, login, { provider, iconOnly: true })),
                ),
                SignUpLink(h),
              ),
            ),
            h.div.class("relative hidden bg-muted md:block").children(
              h.img
                .attrs({ src: options.image, alt: "" })
                .class("absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"),
            ),
          ),
        ),
        Terms(h),
      ),
    ),
  );
};
