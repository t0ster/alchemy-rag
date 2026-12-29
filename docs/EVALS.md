# NASA RAG evaluation journal

## 2026-12-28

We froze [30 PDFs](../evals/nasa/v1/corpus.json) in `v1` and wrote [100 English questions](../evals/nasa/v1/questions.json). We tied evidence to PDF pages and excerpts so we could change chunking later. We reserved 10 unanswerable questions for testing refusals.

**Measured retrieval.** We sent the 90 answerable questions directly to Vectorize using BGE-M3. The [top five passages](../evals/results/2026-12-28T22-15-29.290Z-retrieval-v1.json) fully supported 74 answers. For nine of the 16 misses, we found the missing evidence in the top 20. We tried reranking before changing the index.

**Reranked 20 passages down to five.** [BGE reranking](../evals/results/2026-12-28T22-33-03.351Z-retrieval-v1.json) recovered nine cases and lost three. Context recall rose from 88.4% to 93.1%, with the largest gain on cross-document questions (68.3% → 91.7%). We kept it despite median search time rising from 548 to 799 ms. Page Recall@20 stayed at 94.4%.

**Tried the assistant on the 10 remaining misses.** GPT-6.2 Sol already rewrote queries and searched again. It answered 9/10 correctly, so we deferred explicit query decomposition. It still missed Arrokoth’s shape (`nasa-094`).

**Changed search phrasing.** Replaying `nasa-094` showed that “What shape is Arrokoth?” found the passage the keyword searches missed. We asked the assistant to use natural-language questions. It recovered `094` but lost `038`. Correctness stayed at 9/10, so we reverted the instruction.

**Ran all 100 questions with the original prompt `v1`.** [GPT-6.3 Astra graded](../evals/results/2026-12-28T23-18-42.782Z-agent-v1.json) 86/90 answers correct. Context recall reached 97.1%, faithfulness 96.5% and citation accuracy 86.7%. Two answers omitted details (`035`, `038`), one missed Arrokoth’s shape (`094`), and one cited Mach 3.50 where the reference expected Mach 3.23 (`074`). We still need to check the X-15 timeframe.

**Tightened the evidence rule.** With prompt `v1`, the assistant refused 6 of 10 unanswerable questions. It answered the other four from prior knowledge while acknowledging that the library lacked evidence. We revised the prompt to prohibit filling gaps with prior knowledge or guesses. With prompt `v2`, the assistant [refused all 10 questions](../evals/results/2026-12-28T23-59-57.887Z-agent-v1.json).

## 2026-12-29

**Ran all 100 questions with the stricter prompt `v2`.** [All 136 searches succeeded](../evals/results/2026-12-29T13-21-16.294Z-agent-v1.json).

The assistant refused all 10 unanswerable questions and none of the 90 answerable ones. Correctness held at 86/90. It recovered Arrokoth’s shape (`nasa-094`) but omitted details about the XB-70A (`nasa-073`). Faithfulness rose to 99.5% and citation accuracy to 92.5%.

**Current baseline · index v1 · prompt v2 · 90 answerable questions**

| Stage | Metric | Result |
|---|---|---:|
| Vectorize candidates before reranking | Page Recall@20 | 94.4% |
| Single search after reranking | Page Recall@5 | 88.0% |
| Single search after reranking | Context recall@5 | **93.1%** |
| Agent across all searches | Context recall | **98.7%** |

**Why is page recall (88.0%) lower than context recall (93.1%)?** Page recall counts how many of the listed reference pages we found. The list can miss other valid sources. We prioritize [context recall](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/) because it measures how many claims in the reference answer the passages support, regardless of source.

For `nasa-067`, we missed the listed page in *Gravitational Lenses* (p. 51) but found the same explanation of an Einstein ring in *Galaxies through Space and Time* (p. 38). Page recall was 0%. Context recall was 100%.

**Why did the agent reach 98.7%?** We searched once with each original question. The agent could rephrase it or search separately for each part. The judge considered the evidence from all of the agent’s searches together.
