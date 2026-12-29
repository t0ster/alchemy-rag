import type { Passage } from "@lad2/domain/Document";
import type { Evidence } from "./Dataset.ts";

const pageId = ({ documentId, page }: Pick<Evidence, "documentId" | "page">) => `${documentId}:${page}`;

export const evaluate = (
  evidence: ReadonlyArray<Evidence>,
  top5: ReadonlyArray<typeof Passage.Type>,
  top20: ReadonlyArray<typeof Passage.Type>,
) => {
  const expected = new Set(evidence.map(pageId));
  if (expected.size === 0) throw new Error("Retrieval scoring requires evidence");

  const relevant = (passage: typeof Passage.Type) => expected.has(pageId(passage));
  const recall = (matches: ReadonlyArray<typeof Passage.Type>) =>
    new Set(matches.filter(relevant).map(pageId)).size / expected.size;

  // Count each page once for recall, but keep the original chunk ranks for MRR.
  const first = top5.findIndex(relevant);
  return {
    hitAt5: first !== -1,
    recallAt5: recall(top5),
    recallAt20: recall(top20),
    reciprocalRankAt5: first === -1 ? 0 : 1 / (first + 1),
  };
};

type Scores = ReturnType<typeof evaluate>;

export const summarize = (scores: ReadonlyArray<Scores>) => {
  const mean = (value: (score: Scores) => number) =>
    scores.reduce((sum, score) => sum + value(score), 0) / scores.length;

  return {
    questions: scores.length,
    hitAt5: mean((s) => Number(s.hitAt5)),
    recallAt5: mean((s) => s.recallAt5),
    recallAt20: mean((s) => s.recallAt20),
    mrrAt5: mean((s) => s.reciprocalRankAt5),
  };
};
