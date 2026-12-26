import { createInstance } from "i18next";
import { en } from "./en.ts";

// Tells TypeScript which texts exist, so a misspelled name or a missing {{value}} is an error.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}

const i18n = createInstance({
  lng: "en",
  resources: { en: { translation: en } },
  // The page shows texts as plain text, not HTML, so values stay as they are: Мар'яна, not Мар&#39;яна.
  interpolation: { escapeValue: false },
});
// The texts are passed in directly, so they are ready as soon as this returns.
void i18n.init();

/** The app's texts, in English. */
export const t = i18n.getFixedT("en");
