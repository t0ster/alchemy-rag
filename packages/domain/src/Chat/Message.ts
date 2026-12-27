import * as Schema from "effect/Schema";

/** What a person writes in a chat: more than spaces, and at most 20,000 characters. */
export const MessageText = Schema.String.check(Schema.isPattern(/\S/), Schema.isMaxLength(20_000)).annotate({
  examples: ["How do I bake bread?"],
});
export type MessageText = typeof MessageText.Type;

const TITLE_LENGTH = 100;

/** A chat's title in the sidebar: its first message on one line, cut to 100 characters. */
export const titleOf = (text: MessageText): string => {
  const line = text.trim().replace(/\s+/g, " ");
  // Counted by character, so an emoji is never cut in half.
  const characters = Array.from(line);
  return characters.length <= TITLE_LENGTH ? line : `${characters.slice(0, TITLE_LENGTH).join("").trimEnd()}…`;
};
