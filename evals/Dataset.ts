import { DocumentId } from "@lad2/domain/Document";
import * as Schema from "effect/Schema";

const Text = Schema.String.check(Schema.isPattern(/\S/));

const Document = Schema.Struct({
  path: Text,
  documentId: DocumentId,
});

export const Evidence = Schema.Struct({
  documentId: DocumentId,
  page: Schema.Int.check(Schema.isGreaterThan(0)),
  text: Text,
});
export type Evidence = typeof Evidence.Type;

export const Question = Schema.Struct({
  id: Text,
  category: Schema.Literals([
    "direct_factual",
    "semantic_paraphrase",
    "multi_page",
    "cross_document",
    "explanatory",
    "unanswerable",
  ]),
  question: Text,
  answer: Text,
  evidence: Schema.Array(Evidence).check(Schema.isUnique()),
}).check(
  Schema.makeFilter(({ category, evidence }) => {
    if (category === "unanswerable") return evidence.length === 0 || "Unanswerable questions cannot have evidence";
    if (evidence.length === 0) return "Expected supporting evidence";

    const documents = new Set(evidence.map((item) => item.documentId));
    if (category === "cross_document" && documents.size < 2) return "Expected evidence from multiple documents";
    if (category === "multi_page" && (documents.size !== 1 || new Set(evidence.map((item) => item.page)).size < 2)) {
      return "Expected multiple pages from one document";
    }
  }),
);
export type Question = typeof Question.Type;

export const Dataset = Schema.Struct({
  corpus: Schema.NonEmptyArray(Document),
  questions: Schema.NonEmptyArray(Question),
}).check(
  Schema.makeFilter(({ corpus, questions }) => {
    const documents = new Set(corpus.map((document) => document.documentId));
    if (documents.size !== corpus.length) return "Duplicate document ID";

    const ids = new Set<string>();
    for (const { id, evidence } of questions) {
      if (ids.has(id)) return `Duplicate question ID: ${id}`;
      ids.add(id);
      for (const { documentId } of evidence) {
        if (!documents.has(documentId)) return `${id} references unknown document ${documentId}`;
      }
    }
  }),
);

export const decodeDataset = Schema.decodeUnknownEffect(Dataset);
