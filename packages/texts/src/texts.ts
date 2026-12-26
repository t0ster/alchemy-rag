import { createInstance } from "i18next";
import { en } from "./en.ts";
import type { Language } from "./Language.ts";
import { uk } from "./uk.ts";

// Tells TypeScript which texts exist, so a misspelled name or a missing {{value}} is an error.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}

const i18n = createInstance({
  resources: { en: { translation: en }, uk: { translation: uk } },
  // A text that a language lacks shows in English. The type check should keep this from happening.
  fallbackLng: "en",
  // The page shows texts as plain text, not HTML, so values stay as they are: Мар'яна, not Мар&#39;яна.
  interpolation: { escapeValue: false },
});
// The texts are passed in directly, so they are ready as soon as this returns.
void i18n.init();

// Both languages stay loaded, as the server answers people in either at the same time.
const texts = { en: i18n.getFixedT("en"), uk: i18n.getFixedT("uk") };

/** The app's texts in one language. */
export const textsIn = (language: Language) => texts[language];
export type Texts = ReturnType<typeof textsIn>;

/** The app's texts, in English. */
export const t = textsIn("en");
