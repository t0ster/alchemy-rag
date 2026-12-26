import type { en } from "./en.ts";

/** A translation has to use the same values as the English text, such as {{email}}. */
type Values<Text> = Text extends `${string}{{${infer Name}}}${infer Rest}`
  ? `${string}{{${Name}}}${string}` & Values<Rest>
  : string;

/** The same texts as in English. A text with a count needs every form that the language has. */
type Translation<English, Forms extends string> = {
  readonly [Key in keyof English as Key extends `${infer Base}_${"one" | "other"}` ? `${Base}_${Forms}` : Key]: English[Key] extends string
    ? Values<English[Key]>
    : Translation<English[Key], Forms>;
};

/** Ukrainian has four forms for a count: 1 файл, 2 файли, 5 файлів, 1,5 файла. */
export type Ukrainian = Translation<typeof en, "one" | "few" | "many" | "other">;
