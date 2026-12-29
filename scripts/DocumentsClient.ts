import { State } from "alchemy/State";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Schema from "effect/Schema";
import stack from "../alchemy.run.ts";

const Output = Schema.Struct({ api: Schema.NonEmptyString });

// Match the personal stage name used by alchemy dev.
const user = (process.env.USER || process.env.USERNAME || "").replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "");
export const defaultStage = process.env.ALCHEMY_STAGE || `dev_${user || "unknown"}`;

export const documentsClient = Effect.fn(function* (stage: string) {
  const state = yield* (yield* State);
  const output = yield* state.getOutput({ stack: stack.stackName, stage });
  if (!Schema.is(Output)(output)) {
    return yield* Effect.fail(`No API output for ${stack.stackName} stage ${stage} in local Alchemy state`);
  }

  const url = new URL("/documents", output.api).href;
  const token = yield* Config.Redacted("INGEST_TOKEN");
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.bearerToken(token)),
    HttpClient.filterStatusOk,
  );
  return { url, client };
});
