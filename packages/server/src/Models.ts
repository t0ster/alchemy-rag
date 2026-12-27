import * as AI from "@alchemy.run/ai";
import * as AIAnthropic from "@alchemy.run/ai/Anthropic";
import * as AIOpenAI from "@alchemy.run/ai/OpenAI";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";

/** The model the assistant answers with, by a name of our own: code never names a vendor's model. */
export class Smart extends AI.Model<Smart>()("smart") {}

/**
 * Its settings, from the environment (`.env` in dev):
 * - `LLM_MODEL`, the model's id as its API names it: `claude-…` is Anthropic's, `gpt-…` OpenAI's.
 * - `LLM_API_URL`, optional: a gateway's address, without `/v1`. Unset or empty, the vendor's own API.
 * - `LLM_API_KEY`, a secret.
 */
const Settings = Config.all({
  model: Config.String("LLM_MODEL"),
  apiUrl: Config.option(Config.String("LLM_API_URL")),
});
const apiKey = Config.Redacted("LLM_API_KEY");

/** Whose API a model id belongs to. */
const providerOf = (model: string) =>
  model.startsWith("claude")
    ? Effect.succeed("anthropic" as const)
    : /^(gpt|o\d)/.test(model)
      ? Effect.succeed("openai" as const)
      : Effect.die(`LLM_MODEL "${model}" is neither a claude- nor a gpt- model.`);

/** `Smart`, from whichever API its settings name. */
export const SmartLive = Layer.unwrap(
  Effect.gen(function* () {
    const { model, apiUrl } = yield* Settings;
    const url = Option.getOrUndefined(Option.filter(apiUrl, (url) => url !== ""));
    switch (yield* providerOf(model)) {
      case "anthropic":
        // Anthropic's client adds `/v1/messages` itself.
        return AIAnthropic.Model(Smart, { model, ...(url === undefined ? {} : { apiUrl: url }), apiKey });
      case "openai":
        // OpenAI's client wants `/v1` in its address.
        return AIOpenAI.Model(Smart, {
          model,
          ...(url === undefined ? {} : { apiUrl: `${url}/v1` }),
          apiKey,
          // The gateway requires storage off. The chat already keeps its transcript in the session.
          parameters: { store: false, reasoning: { summary: "auto" } },
        });
    }
  }),
);
