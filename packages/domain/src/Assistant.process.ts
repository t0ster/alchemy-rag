import * as AI from "@alchemy.run/ai";

/**
 * The assistant each chat talks to: one session per chat, keyed like the chat. Only its name is
 * here, where the model's policy can hold it; what it is told and what it runs on are the server's.
 */
export class Assistant extends AI.Process<Assistant>()("Assistant", {}) {}
