import * as Cloudflare from "@alchemy.run/cloudflare";
import type { RuntimeContext } from "alchemy/RuntimeContext";
import type * as Effect from "effect/Effect";

export class PdfContainer extends Cloudflare.Container<
  PdfContainer,
  { extract: (documentId: string, chunksKey: string) => Effect.Effect<{ chunkCount: number }, string, RuntimeContext> }
>()("PdfContainer") {}
