import type { Html } from "effect/ui/html";
import type { Styled } from "../../lib/ui.ts";
import { Button } from "../ui/button.ts";
import { Field, FieldDescription, FieldError, FieldLabel, FieldSeparator } from "../ui/field.ts";
import { Input } from "../ui/input.ts";
import { Spinner } from "../ui/spinner.ts";
import { type Brand, brands } from "./brands.ts";
import { link } from "./nav.ts";

/** What the caller keeps for a login form. */
export interface LoginControl<M> {
  readonly email: string;
  readonly password: string;
  readonly onEmail: (email: string) => M;
  readonly onPassword: (password: string) => M;
  readonly onSubmit: M;
  readonly onProvider?: (provider: Brand) => M;
  /** Waits for an answer. */
  readonly busy?: boolean;
  /** Why the last try failed. */
  readonly error?: string | undefined;
}

export const EmailField = <M>(h: Html.H<M>, login: LoginControl<M>) =>
  Field(h).children(
    FieldLabel(h, { for: "email" }).children("Email"),
    Input(h, {
      value: login.email,
      onUpdate: login.onEmail,
      type: "email",
      placeholder: "m@example.com",
      element: h.input.attrs({ id: "email", name: "email", autocomplete: "email", required: "" }),
    }),
  );

export const PasswordField = <M>(h: Html.H<M>, login: LoginControl<M>, options: { readonly linkClass: string }) =>
  Field(h, { invalid: login.error !== undefined }).children(
    h.div.class("flex items-center").children(
      FieldLabel(h, { for: "password" }).children("Password"),
      link(h).class(`ml-auto text-sm hover:underline ${options.linkClass}`).children("Forgot your password?"),
    ),
    Input(h, {
      value: login.password,
      onUpdate: login.onPassword,
      type: "password",
      element: h.input.attrs({
        id: "password",
        name: "password",
        autocomplete: "current-password",
        required: "",
        "aria-invalid": login.error === undefined ? undefined : "true",
        "aria-describedby": login.error === undefined ? undefined : "password-error",
      }),
    }),
    FieldError(h, { errors: login.error === undefined ? [] : [login.error], id: "password-error" }),
  );

export const LoginButton = <M>(h: Html.H<M>, login: LoginControl<M>) =>
  Button(h, { type: "submit", disabled: login.busy === true }).children(login.busy && Spinner(h), "Login");

export const ProviderButton = <M>(
  h: Html.H<M>,
  login: LoginControl<M>,
  options: { readonly provider: Brand; readonly iconOnly?: boolean },
) => {
  const { iconOnly, provider } = options;
  return Button(h, { variant: "outline", type: "button", disabled: login.busy === true, onPress: login.onProvider?.(provider) }).children(
    h.svg.attrs({ viewBox: "0 0 24 24", "aria-hidden": "true" }).children(h.path.attrs({ d: brands[provider], fill: "currentColor" })),
    iconOnly ? h.span.class("sr-only").children(`Login with ${provider}`) : `Login with ${provider}`,
  );
};

export const OrContinueWith = <M>(h: Html.H<M>) =>
  FieldSeparator(h, { text: "Or continue with", class: "*:data-[slot=field-separator-content]:bg-card" });

export const SignUpLink = <M>(h: Html.H<M>, options: Styled = {}) =>
  FieldDescription(h, { class: `text-center ${options.class ?? ""}` }).children("Don't have an account? ", link(h).children("Sign up"));

export const Terms = <M>(h: Html.H<M>) =>
  FieldDescription(h, { class: "px-6 text-center" }).children(
    "By clicking continue, you agree to our ",
    link(h).children("Terms of Service"),
    " and ",
    link(h).children("Privacy Policy"),
    ".",
  );
