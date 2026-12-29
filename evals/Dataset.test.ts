import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Dataset, decodeDataset, Question } from "./Dataset.ts";
import corpus from "./nasa/v1/corpus.json" with { type: "json" };
import questions from "./nasa/v1/questions.json" with { type: "json" };

it.effect("decodes the frozen NASA benchmark", () =>
  decodeDataset({ corpus, questions }).pipe(
    Effect.map((dataset) => {
      expect(dataset.corpus).toHaveLength(30);
      expect(dataset.questions).toHaveLength(100);
    }),
  ),
);

const question = questions[0];
const item = question.evidence[0];
const valid = Schema.is(Question);

it("requires a positive PDF page and nonblank evidence", () => {
  expect(valid({ ...question, evidence: [{ ...item, page: 0 }] })).toBe(false);
  expect(valid({ ...question, evidence: [{ ...item, text: " " }] })).toBe(false);
});

it("checks evidence against the question category", () => {
  expect(valid({ ...question, evidence: [] })).toBe(false);
  expect(valid({ ...question, category: "unanswerable" })).toBe(false);
  expect(valid({ ...question, category: "multi_page", evidence: [item, { ...item, text: "Another passage" }] })).toBe(false);
  expect(valid({ ...question, category: "cross_document", evidence: [item, { ...item, page: 2 }] })).toBe(false);
});

it("rejects duplicate IDs and references outside the corpus", () => {
  const isDataset = Schema.is(Dataset);
  expect(isDataset({ corpus, questions: [question, question] })).toBe(false);
  expect(isDataset({ corpus: [...corpus, corpus[0]], questions })).toBe(false);
  expect(isDataset({ corpus: corpus.filter((doc) => doc.documentId !== item.documentId), questions })).toBe(false);
});
