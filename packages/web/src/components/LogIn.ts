import type { Texts } from "@lad2/texts/texts";
import { Effect, Redacted } from "effect";
import { Component, Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";
import { Icon } from "./ui/lib/ui.ts";
import { Button } from "./ui/button.ts";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "./ui/field.ts";
import { InputOTP, InputOTPGroup, InputOTPRoot, InputOTPSlot } from "./ui/input-otp.ts";
import { Input } from "./ui/input.ts";
import { Spinner } from "./ui/spinner.ts";

// Logging in and signing up are one flow: AuthStart, then AuthCode for an email
// address, then AuthName for someone new. Google skips the last two.

export const codeLength = 6;

export interface AuthPage {
  /** The texts, in the page's language. */
  readonly t: Texts;
  readonly logo: IconNode;
  readonly company: string;
  /**
   * Puts the cursor in the first field. Leave it out for a page that isn't the
   * answer to something the person did, such as a preview in a frame.
   */
  readonly focus?: boolean | undefined;
}

const FocusField = Mount.make("FocusField", {}, (node: HTMLElement) =>
  Effect.sync(() => {
    node.querySelector<HTMLInputElement>("input:not([tabindex='-1'])")?.focus();
    return Component.noop;
  }),
);

/** The logo and title stay in place from step to step, whatever is below. */
const Page = <M>(
  h: Html.H<M>,
  page: AuthPage,
  options: {
    /** Unique to the step, so each one starts anew. */
    readonly key: string;
    readonly title: string;
    readonly description: View.Input<M>;
    readonly children: View.Input<M>;
  },
) => {
  const main = h.main.key(options.key).class("flex min-h-svh justify-center bg-background px-6 pt-[10svh] pb-10 md:pt-[18svh]");
  return (page.focus ? main.onMount(FocusField()) : main).children(
    h.div.class("flex w-full max-w-xs flex-col gap-8").children(
      h.div.class("flex flex-col items-center gap-6 text-center").children(
        h.div.class("flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground").children(
          Icon(h, page.logo, { class: "size-5" }),
          h.span.class("sr-only").children(page.company),
        ),
        h.div.class("flex w-full flex-col gap-2").children(
          h.h1.class("text-2xl font-semibold tracking-tight text-balance").children(options.title),
          h.p.class("text-sm text-balance break-words text-muted-foreground").children(options.description),
        ),
      ),
      options.children,
    ),
  );
};

/** A spinner that a screen reader announces in the page's language. */
const LoadingSpinner = <M>(h: Html.H<M>, t: Texts) => Spinner(h, { label: t("app.loading") });

const errorsOf = (error: string | undefined) => (error === undefined ? [] : [error]);

/** Google asks for its own four colors, the one place with colors outside the theme. */
const GoogleLogo = <M>(h: Html.H<M>) =>
  h.svg.attrs({ viewBox: "0 0 48 48", "aria-hidden": "true" }).children(
    (
      [
        ["#EA4335", "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"],
        ["#4285F4", "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"],
        ["#FBBC05", "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"],
        ["#34A853", "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"],
      ] as const
    ).map(([fill, d]) => h.path.attrs({ d, fill })),
  );

const TextField = <M>(
  h: Html.H<M>,
  options: {
    readonly name: string;
    readonly label: string;
    readonly type: string;
    readonly autocomplete: string;
    readonly placeholder?: string;
    readonly value: string;
    readonly onUpdate: (value: string) => M;
    readonly error: string | undefined;
    readonly disabled: boolean;
  },
) => {
  const { error, name } = options;
  return Field(h, { invalid: error !== undefined }).children(
    FieldLabel(h, { for: name }).children(options.label),
    Input(h, {
      class: "h-9",
      type: options.type,
      placeholder: options.placeholder,
      value: options.value,
      disabled: options.disabled,
      onUpdate: options.onUpdate,
      element: h.input.attrs({
        id: name,
        name,
        autocomplete: options.autocomplete,
        "aria-invalid": error === undefined ? undefined : "true",
        "aria-describedby": error === undefined ? undefined : `${name}-error`,
      }),
    }),
    FieldError(h, { errors: errorsOf(error), id: `${name}-error` }),
  );
};

export interface AuthStartOptions<M> extends AuthPage {
  readonly email: string;
  readonly onEmail: (email: string) => M;
  readonly onSubmit: M;
  readonly onGoogle: M;
  /** What the person waits for. */
  readonly busy?: "google" | "email" | undefined;
  readonly emailError?: string | undefined;
  readonly googleError?: string | undefined;
}

/** The first step, the same for a new person and for one with an account. */
export const AuthStart = <M>(h: Html.H<M>, options: AuthStartOptions<M>) => {
  const { busy, company, t } = options;
  return Page(h, options, {
    key: "start",
    title: t("logIn.heading"),
    description: t("logIn.welcome", { company }),
    children: h.form.attr("novalidate", "").on("submit", options.onSubmit).children(
      FieldGroup(h).children(
        Field(h).children(
          Button(h, { variant: "outline", size: "lg", type: "button", disabled: busy !== undefined, onPress: options.onGoogle }).children(
            busy === "google" ? LoadingSpinner(h, t) : GoogleLogo(h),
            t("logIn.google"),
          ),
          FieldError(h, { errors: errorsOf(options.googleError), class: "text-center text-balance" }),
        ),
        FieldSeparator(h, { text: t("logIn.or") }),
        TextField(h, {
          name: "email",
          label: t("logIn.email"),
          type: "email",
          autocomplete: "email",
          placeholder: "name@example.com",
          value: options.email,
          onUpdate: options.onEmail,
          error: options.emailError,
          disabled: busy !== undefined,
        }),
        Button(h, { type: "submit", size: "lg", disabled: busy !== undefined }).children(
          busy === "email" && LoadingSpinner(h, t),
          t("logIn.submit"),
        ),
        FieldDescription(h, { class: "text-center text-xs text-balance" }).children(
          t("logIn.agree"),
          h.a.attr("href", "#").children(t("logIn.terms")),
          t("logIn.and"),
          h.a.attr("href", "#").children(t("logIn.privacy")),
          ".",
        ),
      ),
    ),
  });
};

export interface AuthCodeOptions<M> extends AuthPage {
  readonly email: string;
  readonly code: Redacted.Redacted<string>;
  readonly onCode: (code: Redacted.Redacted<string>) => M;
  /** Every digit is there. There is no button to press. */
  readonly onComplete: (code: Redacted.Redacted<string>) => M;
  readonly onResend: M;
  /** Back to the first step, for another address. */
  readonly onBack: M;
  readonly busy?: "checking" | "sending" | undefined;
  readonly error?: string | undefined;
  /** The code no longer works: the field takes no more digits, and a new code is what to ask for. */
  readonly needsNewCode?: boolean | undefined;
  /** A new code is on its way, after `onResend`. */
  readonly resent?: boolean | undefined;
}

/** The code from the email. */
export const AuthCode = <M>(h: Html.H<M>, options: AuthCodeOptions<M>) => {
  const { busy, error, needsNewCode, t } = options;
  return Page(h, options, {
    key: "code",
    title: t("logInCode.title"),
    description: [t("logInCode.sentTo", { length: codeLength }), h.span.class("font-medium text-foreground").children(options.email)],
    children: h.div.class("flex flex-col gap-6").children(
      Field(h, { invalid: error !== undefined, class: "gap-3" }).children(
        InputOTP(h, {
          key: "code",
          props: {
            value: options.code,
            length: codeLength,
            // Read-only and not disabled, which would take the cursor away.
            readOnly: busy !== undefined,
            disabled: needsNewCode === true,
          },
          onEmit: {
            Updated: ({ value }) => options.onCode(value),
            Completed: ({ value }) => options.onComplete(value),
            Rejected: () => undefined,
          },
          view: (otp) =>
            InputOTPRoot(h, otp, { label: t("logInCode.code") }).children(
              InputOTPGroup(h, { class: "w-full" }).children(
                Array.from({ length: codeLength }, (_, index) =>
                  InputOTPSlot(h, otp, { index, class: "h-12 w-auto min-w-0 flex-1 text-lg" }).attrs({
                    // Effect UI would say the box's place in English ("2 of 6"), so each box is named here.
                    "aria-label": t("logInCode.digit", { number: index + 1, length: codeLength }),
                    "aria-invalid": error === undefined ? undefined : "true",
                    "aria-describedby": error === undefined ? undefined : "code-error",
                  }),
                ),
              ),
            ),
        }),
        // The line keeps its height, so nothing below moves as it changes.
        h.div.class("flex min-h-5 items-center justify-center gap-2 text-center text-sm text-muted-foreground").attr("aria-live", "polite").children(
          busy === "checking"
            ? [LoadingSpinner(h, t), t("logInCode.checking")]
            : error !== undefined
              ? FieldError(h, { errors: errorsOf(error), id: "code-error" })
              : options.resent
                ? t("logInCode.resent")
                : undefined,
        ),
      ),
      h.div.class("flex flex-col items-center gap-1").children(
        Button(h, {
          variant: needsNewCode ? "default" : "link",
          size: "lg",
          class: needsNewCode ? "mb-1 w-full" : "text-muted-foreground",
          disabled: busy !== undefined,
          onPress: options.onResend,
        }).children(busy === "sending" && LoadingSpinner(h, t), needsNewCode ? t("logInCode.resend") : t("logInCode.notReceived")),
        Button(h, { variant: "link", size: "lg", class: "text-muted-foreground", disabled: busy !== undefined, onPress: options.onBack }).children(
          t("logInCode.back"),
        ),
      ),
    ),
  });
};

export interface AuthNameOptions<M> extends AuthPage {
  readonly email: string;
  readonly name: string;
  readonly onName: (name: string) => M;
  readonly onSubmit: M;
  readonly busy?: boolean | undefined;
  readonly error?: string | undefined;
}

/** The last step for someone new. The address shows which account this makes. */
export const AuthName = <M>(h: Html.H<M>, options: AuthNameOptions<M>) => {
  const { t } = options;
  return Page(h, options, {
    key: "name",
    title: t("logInName.title"),
    description: [t("logInName.account"), h.span.class("font-medium text-foreground").children(options.email)],
    children: h.form.attr("novalidate", "").on("submit", options.onSubmit).children(
      FieldGroup(h).children(
        TextField(h, {
          name: "name",
          label: t("logInName.name"),
          type: "text",
          autocomplete: "name",
          value: options.name,
          onUpdate: options.onName,
          error: options.error,
          disabled: options.busy === true,
        }),
        Button(h, { type: "submit", size: "lg", disabled: options.busy === true }).children(options.busy && LoadingSpinner(h, t), t("logInName.submit")),
      ),
    ),
  });
};
