import { textsIn } from "@lad2/texts/texts";
import { Redacted } from "effect";
import { CircleCheck, GalleryVerticalEnd } from "lucide";
import { AuthCode, type AuthCodeOptions, AuthName, AuthStart, type AuthStartOptions } from "#components/LogIn";
import { Button } from "#components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "#components/ui/empty";
import { Icon } from "#components/ui/lib/ui";
import { demo, type Entry } from "../demo.ts";

// Every state is a point in the same flow, so each one goes on to the end.

interface AuthModel {
  readonly step: "start" | "code" | "name" | "done";
  readonly email: string;
  readonly code: Redacted.Redacted<string>;
  readonly name: string;
  readonly busy: AuthStartOptions<never>["busy"] | AuthCodeOptions<never>["busy"] | "saving";
  readonly emailError: string | undefined;
  readonly googleError: string | undefined;
  readonly codeError: string | undefined;
  readonly nameError: string | undefined;
  readonly needsNewCode: boolean;
  readonly resent: boolean;
  /** Someone moved here from another step. */
  readonly moved: boolean;
}

const noCode = Redacted.make("");
const calm = {
  busy: undefined,
  emailError: undefined,
  googleError: undefined,
  codeError: undefined,
  nameError: undefined,
  needsNewCode: false,
  resent: false,
};
const start: AuthModel = { ...calm, step: "start", email: "", code: noCode, name: "", moved: false };

const sampleCode = "123456";
const sampleMember = "m@example.com";
const invalidEmail = "Enter a full email address, such as name@example.com.";
const wrongCode = "That code isn't right. Check it and try again.";

const authFlow = (from: Partial<AuthModel>) =>
  demo<AuthModel>("Auth", { ...start, ...from }, (h, model, set) => {
    const page = { t: textsIn("en"), logo: GalleryVerticalEnd, company: "Acme Inc.", focus: model.moved };
    const { busy, email } = model;
    switch (model.step) {
      case "start":
        return AuthStart(h, {
          ...page,
          email,
          busy: busy === "google" || busy === "email" ? busy : undefined,
          emailError: model.emailError,
          googleError: model.googleError,
          onEmail: (email) => set({ email, emailError: undefined }),
          onSubmit: /^\S+@\S+\.\S+$/.test(email.trim())
            ? set({ ...calm, email: email.trim(), busy: "email" }, { ...calm, step: "code", code: noCode, moved: true })
            : set({ ...calm, emailError: invalidEmail }),
          onGoogle: set({ ...calm, busy: "google" }, { ...calm, step: "done", email: sampleMember }),
        });
      case "code":
        return AuthCode(h, {
          ...page,
          email,
          code: model.code,
          busy: busy === "checking" || busy === "sending" ? busy : undefined,
          error: model.codeError,
          needsNewCode: model.needsNewCode,
          resent: model.resent,
          onCode: (code) => set({ code, codeError: undefined, resent: false }),
          onComplete: (code) =>
            set(
              { ...calm, busy: "checking" },
              Redacted.value(code) === sampleCode
                ? { ...calm, step: email === sampleMember ? "done" : "name", moved: true }
                : { ...calm, code: noCode, codeError: wrongCode },
            ),
          onResend: set({ resent: false, busy: "sending" }, { ...calm, code: noCode, resent: true }),
          onBack: set({ ...calm, step: "start", moved: true }),
        });
      case "name":
        return AuthName(h, {
          ...page,
          email,
          name: model.name,
          busy: busy === "saving",
          error: model.nameError,
          onName: (name) => set({ name, nameError: undefined }),
          onSubmit:
            model.name.trim() === ""
              ? set({ nameError: "Enter your name." })
              : set({ ...calm, busy: "saving" }, { ...calm, step: "done" }),
        });
      case "done":
        return h.main.key("done").class("flex min-h-svh").children(
          Empty(h).children(
            EmptyHeader(h).children(
              EmptyMedia(h, { variant: "icon" }).children(Icon(h, CircleCheck)),
              EmptyTitle(h).children("You're logged in"),
              EmptyDescription(h).children(`The app opens here for ${email}.`),
            ),
            EmptyContent(h).children(Button(h, { variant: "outline", onPress: set(start) }).children("Start again")),
          ),
        );
    }
  });

const code = { step: "code", email: "name@example.com" } as const;
const name = { step: "name", email: "name@example.com" } as const;

export const logIn: Entry = {
  title: "Log in",
  description: `Log in or sign up, with Google or a code by email. Click through to the end from any step: the code is ${sampleCode}, and ${sampleMember} already has an account.`,
  examples: [
    { step: "Start", name: "Default", demo: authFlow({}) },
    { step: "Start", name: "Sending code", demo: authFlow({ email: "name@example.com", busy: "email" }) },
    { step: "Start", name: "Invalid email", demo: authFlow({ email: "name@example", emailError: invalidEmail }) },
    { step: "Start", name: "Google failed", demo: authFlow({ googleError: "Google didn't log you in. Try again, or use your email." }) },
    { step: "Code", name: "Default", demo: authFlow(code) },
    { step: "Code", name: "Checking", demo: authFlow({ ...code, code: Redacted.make(sampleCode), busy: "checking" }) },
    { step: "Code", name: "Wrong code", demo: authFlow({ ...code, codeError: wrongCode }) },
    { step: "Code", name: "Code expired", demo: authFlow({ ...code, codeError: "This code has expired.", needsNewCode: true }) },
    { step: "Code", name: "New code sent", demo: authFlow({ ...code, resent: true }) },
    { step: "Name", name: "Default", demo: authFlow(name) },
    { step: "Name", name: "Saving", demo: authFlow({ ...name, name: "Sam Lee", busy: "saving" }) },
  ],
};
