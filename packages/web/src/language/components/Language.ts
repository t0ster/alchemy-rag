import { Language as LanguageCode } from "@lad2/texts/Language";
import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";

export const LanguageMessage = UiSchema.TaggedEnum({ Chose: { language: LanguageCode } });

/** Remembers the choice for a year. In a cookie, as the server needs it for the mail with the code. */
export class SaveLanguage extends Command.Service<SaveLanguage>()("lad2/SaveLanguage", {
  args: { language: LanguageCode },
}) {
  static readonly layer = this.toLayer(({ language }) =>
    Effect.sync(() => {
      document.cookie = `language=${language}; path=/; max-age=31536000; samesite=lax`;
    }),
  );
}

/** The language of the whole site. Every component that shows text reads it, and the switch changes it. */
export const Language = Component.define({
  name: "Language",
  /** The language to start in. */
  props: Schema.Struct({ initial: LanguageCode }),
  model: Schema.Struct({ language: LanguageCode }),
  message: LanguageMessage,
  shares: { value: ({ model }) => model.language, receives: ["Chose"] },
  // A reload starts from the cookie, not from the language the page had when its history was saved.
  restore: false,
}).make({
  init: ($) => ({ language: $.props.initial }),
  update: {
    Chose: ($, { language }) => $.evolve({ language }).run(SaveLanguage.make({ language }).pipe(Command.asNoop)),
  },
});
