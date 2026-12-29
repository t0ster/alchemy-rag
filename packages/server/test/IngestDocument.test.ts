import { expect, it } from "@effect/vitest";
import { DocumentNamespace } from "@lad2/domain/Document";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { IngestDocument } from "../src/IngestDocument.ts";

const documentId = "M3yDdMzcaCuyZ4zz3b2qy9gsAoIiytwY34ug2Wxdz5M";
const pdf = { documentId, title: "Cave of the Winds" };

it.effect("reuses a run only for the same document and namespace", () =>
  Effect.gen(function* () {
    const baseline = { ...pdf, namespace: "v1" };
    const run = yield* IngestDocument.executionId(baseline);

    expect(yield* IngestDocument.executionId({ ...baseline, title: "Renamed" })).toBe(run);
    expect(yield* IngestDocument.executionId({ ...pdf, namespace: "v2" })).not.toBe(run);
    expect(yield* IngestDocument.executionId({ ...baseline, documentId: "a".repeat(43) })).not.toBe(run);
  }),
);

it("limits namespaces to safe path segments that fit in vector IDs", () => {
  const valid = Schema.is(DocumentNamespace);
  expect(valid("overlap-10")).toBe(true);
  for (const name of ["", "../base", "a:b", "a".repeat(12)]) expect(valid(name)).toBe(false);
});
