import { Schema } from "effect";

/** The languages of the site, each by its own name. */
export const languages = { en: "English", uk: "Українська" };

export const Language = Schema.Literals(["en", "uk"]);
export type Language = typeof Language.Type;

const isLanguage = Schema.is(Language);

/** The choice in the visitor's cookie, or else the first of their browser's languages that the site has. */
export const pickLanguage = (cookie: string | null | undefined, wanted: ReadonlyArray<string>): Language =>
  [/(?:^|; )language=(\w+)/.exec(cookie ?? "")?.[1], ...wanted]
    .map((tag) => tag?.trim().split(/[-;]/)[0]?.toLowerCase())
    .find(isLanguage) ?? "en";
