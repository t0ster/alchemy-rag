import { expect, it } from "@effect/vitest";
import { evaluate } from "./Retrieval.ts";

const first = { documentId: "a".repeat(43), title: "Hubble", page: 12, text: "Optics", score: 0.8 };
const second = { ...first, page: 13 };
const unrelated = { ...first, documentId: "b".repeat(43) };

it("counts distinct pages for recall but retains duplicate chunk ranks", () => {
  const evidence = [first, { ...first, text: "Mirror" }, second];
  const top5 = [unrelated, unrelated, first, first];

  expect(evaluate(evidence, top5, [first, second])).toEqual({
    hitAt5: true,
    recallAt5: 0.5,
    recallAt20: 1,
    reciprocalRankAt5: 1 / 3,
  });
});

it("does not infer top-five hits from the top-twenty query", () => {
  expect(evaluate([first], [unrelated], [first])).toEqual({
    hitAt5: false,
    recallAt5: 0,
    recallAt20: 1,
    reciprocalRankAt5: 0,
  });
});
