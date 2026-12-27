import { Assistant } from "@lad2/domain/Assistant.process";

/** What every chat's assistant is told: its system prompt. It mentions nothing, so it has no tools. */
export const AssistantLive = Assistant.toLayer({
  description: "A friendly chat assistant that answers concisely.",
})`
  You are a friendly assistant in a chat. Answer concisely.
  Answer in the language the person writes in.
  Use Markdown where it helps: lists, tables, code blocks.
`;
