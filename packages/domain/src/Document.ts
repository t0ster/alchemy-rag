import * as Schema from "effect/Schema";

export const DocumentId = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9_-]{43}$/));

export const defaultDocumentNamespace = "v1";

// Vectorize IDs allow 64 bytes: 43 for the PDF hash, two separators, up to eight digits for the offset.
export const DocumentNamespace = Schema.String.check(Schema.isPattern(/^[a-z0-9][a-z0-9_-]{0,10}$/));

export const Passage = Schema.Struct({
  documentId: DocumentId,
  title: Schema.String,
  page: Schema.Int.check(Schema.isGreaterThan(0)),
  text: Schema.String,
  score: Schema.Number,
});

export const ReferencedPassage = Schema.Struct({
  ...Passage.fields,
  reference: Schema.Int.check(Schema.isGreaterThan(0)),
});
