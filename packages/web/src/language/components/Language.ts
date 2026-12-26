import { Language as LanguageCode } from "@lad2/texts/Language";
import { Schema } from "effect";
import { Component } from "effect/ui";

/** The language of the whole site. Every component that shows text reads it. */
export const Language = Component.define({
  name: "Language",
  /** The language to start in. */
  props: Schema.Struct({ initial: LanguageCode }),
  model: Schema.Struct({ language: LanguageCode }),
  message: Schema.Never,
  shares: ({ model }) => model.language,
}).make({
  init: ($) => ({ language: $.props.initial }),
  update: ($) => $.model,
});
