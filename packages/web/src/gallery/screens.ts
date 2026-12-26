import type { Entry } from "./demo.ts";
import { aiChat } from "./examples/ai-chat.ts";
import { logIn } from "./examples/log-in.ts";

/** The product's own screens, a flow in one entry, in the order of the menu. */
export const screens: ReadonlyArray<readonly [name: string, entry: Entry]> = Object.entries<Entry>({
  "log-in": logIn,
  "ai-chat": aiChat,
});
