import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

export const Documents = Cloudflare.R2.Bucket("Documents", Alchemy.Stage.pipe(
  Effect.map((stage) => ({ name: `lad2-documents-${stage.replaceAll("_", "-")}` })),
)).pipe(Alchemy.remote());

export const DocumentIndex = Cloudflare.Vectorize.Index("DocumentIndex", {
  dimensions: 1024,
  metric: "cosine",
});
