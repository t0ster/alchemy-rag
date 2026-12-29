import { BunRuntime, BunServices } from "@effect/platform-bun";
import { defaultDocumentNamespace, DocumentNamespace, Passage } from "@lad2/domain/Document";
import { localState } from "alchemy";
import { Command, Flag } from "effect/cli";
import * as Console from "effect/Console";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Schema from "effect/Schema";
import { AgentResult, searchesFrom } from "../evals/Agent.ts";
import { makeJudge } from "../evals/ContextRecall.ts";
import { decodeDataset } from "../evals/Dataset.ts";
import corpus from "../evals/nasa/v1/corpus.json" with { type: "json" };
import questions from "../evals/nasa/v1/questions.json" with { type: "json" };
import { evaluate, summarize } from "../evals/Retrieval.ts";
import { defaultStage, documentsClient } from "./DocumentsClient.ts";

const Results = Schema.Struct({
  latencyMs: Schema.Number,
  matches: Schema.Array(Schema.Struct({ ...Passage.fields, id: Schema.String })),
});

const readResults = HttpClientResponse.schemaBodyJson(Schema.Struct({
  embedding: Schema.String,
  reranker: Schema.String,
  embeddingMs: Schema.Number,
  top5: Results,
  top20: Results,
}));

const latency = (times: number[]) => {
  times.sort((a, b) => a - b);
  return { p50: times[Math.ceil(times.length * 0.5) - 1], p95: times[Math.ceil(times.length * 0.95) - 1] };
};

const percent = (score: number) => `${(score * 100).toFixed(1)}%`;

const options = {
  stage: Flag.String("stage").pipe(Flag.withDefault(defaultStage)),
  question: Flag.String("question").pipe(Flag.withDescription("Question ID, repeat to select several"), Flag.atLeast(0)),
  category: Flag.String("category").pipe(Flag.withDescription("Filter by dataset category"), Flag.optional),
  limit: Flag.Int("limit").pipe(Flag.withDescription("Run the first N matching questions"), Flag.optional),
  concurrency: Flag.Int("concurrency").pipe(
    Flag.withSchema(Schema.Int.check(Schema.isGreaterThan(0))),
    Flag.withDescription("Maximum questions running at once"),
    Flag.withDefault(5),
  ),
  judge: Flag.Boolean("judge").pipe(Flag.withDescription("Use --no-judge to skip grading"), Flag.withDefault(true)),
  verbose: Flag.Boolean("verbose").pipe(Flag.withDefault(false)),
};

const prepare = Effect.fn(function* (
  mode: "retrieval" | "agent",
  { stage, question, category, limit, concurrency, judge }: Command.Command.Config.Infer<typeof options>,
) {
  const dataset = yield* decodeDataset({ corpus, questions });
  const filtered = dataset.questions.filter((q) =>
    (mode === "agent" || q.category !== "unanswerable") &&
    (category._tag === "None" || category.value === q.category) &&
    (!question.length || question.includes(q.id)),
  );
  if (!filtered.length || (question.length && filtered.length !== new Set(question).size)) {
    return yield* Effect.fail("No matching questions or invalid question IDs for this mode");
  }
  if (limit._tag === "Some" && limit.value < 1) return yield* Effect.fail("Expected a positive limit");
  const selected = filtered.slice(0, limit._tag === "Some" ? limit.value : undefined);
  const grader = judge ? yield* makeJudge : undefined;
  const { url, client } = yield* documentsClient(stage);
  const timestamp = new Date().toISOString();
  yield* Console.log(`nasa/v1 · ${mode} · ${stage} · ${selected.length} questions · concurrency ${concurrency}`);

  const save = Effect.fn(function* (
    settings:
      | { namespace: string; embedding: string; reranker: string }
      | Pick<typeof AgentResult.Type, "namespace" | "model" | "promptVersion" | "systemPrompt">,
    summary: unknown,
    itemResults: ReadonlyArray<unknown>,
  ) {
    const config = { stage, concurrency, ...settings, judge: grader?.model, judgeEffort: grader?.effort };
    const report = { dataset: "nasa/v1", mode, timestamp, config, summary, itemResults };
    const path = `evals/results/${timestamp.replaceAll(":", "-")}-${mode}-${config.namespace}.json`;
    yield* Effect.promise(() => Bun.write(path, JSON.stringify(report, null, 2) + "\n", { createPath: true }));
    yield* Console.log(`Report: ${path}`);
  });

  return { selected, grader, url, client, save };
});

const retrieval = Command.make(
  "retrieval",
  {
    ...options,
    namespace: Flag.String("namespace").pipe(Flag.withSchema(DocumentNamespace), Flag.withDefault(defaultDocumentNamespace)),
  },
  Effect.fn(function* (flags) {
    const { namespace, verbose } = flags;
    const { selected, grader, url, client, save } = yield* prepare("retrieval", flags);

    const itemResults = yield* Effect.forEach(selected, Effect.fn(function* (item) {
      const request = HttpClientRequest.post(`${url}/retrieval`).pipe(
        HttpClientRequest.setUrlParam("namespace", namespace),
        HttpClientRequest.bodyText(item.question),
      );
      const result = yield* client.execute(request).pipe(Effect.flatMap(readResults));
      const scores = evaluate(item.evidence, result.top5.matches, result.top20.matches);
      const contextRecall = grader ? yield* grader.score(item, result.top5.matches) : undefined;
      if (verbose) yield* Console.log(item.id, item.question, { ...scores, contextRecall: contextRecall?.score });

      return { ...item, ...result, ...scores, contextRecall };
    }), { concurrency: flags.concurrency });

    const summarizeItems = (items: typeof itemResults) => {
      const judgments = items.flatMap((item) => item.contextRecall ? [item.contextRecall.score] : []);
      return {
        ...summarize(items),
        contextRecall: judgments.length ? judgments.reduce((sum, score) => sum + score, 0) / judgments.length : undefined,
      };
    };

    const groups = Map.groupBy(itemResults, (item) => item.category);
    const summary = {
      ...summarizeItems(itemResults),
      byCategory: Object.fromEntries(Array.from(groups, ([category, items]) => [category, summarizeItems(items)])),
      latencyMs: {
        embedding: latency(itemResults.map((item) => item.embeddingMs)),
        top5: latency(itemResults.map((item) => item.top5.latencyMs)),
        top20: latency(itemResults.map((item) => item.top20.latencyMs)),
      },
    };

    yield* Console.log(`Hit@5      ${percent(summary.hitAt5)}
Recall@5   ${percent(summary.recallAt5)}
Recall@20  ${percent(summary.recallAt20)}
MRR@5      ${summary.mrrAt5.toFixed(3)}`);
    if (summary.contextRecall !== undefined) yield* Console.log(`Context recall@5  ${percent(summary.contextRecall)}`);
    const { embedding, reranker } = itemResults[0];
    yield* save({ namespace, embedding, reranker }, summary, itemResults);
  }),
).pipe(Command.withDescription("Search directly and score the reranked passages"));

const average = (values: ReadonlyArray<number | undefined>) => {
  const scores = values.filter((value) => value !== undefined);
  return scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : undefined;
};

const agent = Command.make(
  "agent",
  options,
  Effect.fn(function* (flags) {
    const { selected, grader, url, client, save } = yield* prepare("agent", flags);
    const itemResults = yield* Effect.forEach(selected, Effect.fn(function* (item, index) {
      if (flags.verbose) yield* Console.log(`[${index + 1}/${selected.length}] ${item.id} ${item.question}`);
      const request = HttpClientRequest.post(`${url}/agent`).pipe(HttpClientRequest.bodyText(item.question));
      const [duration, { entries, ...result }] = yield* client.execute(request).pipe(
        Effect.flatMap(HttpClientResponse.schemaBodyJson(AgentResult)),
        Effect.timed,
      );
      const searches = yield* searchesFrom(entries);
      const passages = searches.flatMap((search) => search.passages);
      const contextRecall = grader && item.evidence.length ? yield* grader.score(item, passages) : undefined;
      const judgment = grader ? yield* grader.judgeAnswer(item, result.response, passages) : undefined;

      if (flags.verbose) {
        for (const search of searches) yield* Console.log("Search", search.query);
        yield* Console.log(result.response, { contextRecall: contextRecall?.score, correct: judgment?.correct });
      }
      return { ...item, ...result, latencyMs: Duration.toMillis(duration), searches, contextRecall, judgment };
    }), { concurrency: flags.concurrency });

    const summarizeItems = (items: typeof itemResults) => ({
      questions: items.length,
      searches: average(items.map((i) => i.searches.length)),
      failedSearches: items.flatMap((i) => i.searches).filter((search) => search.failed).length,
      contextRecall: average(items.map((i) => i.contextRecall?.score)),
      answerCorrectness: average(items.map((i) => i.judgment && i.evidence.length ? Number(i.judgment.correct) : undefined)),
      faithfulness: average(items.map((i) => i.judgment?.faithfulness)),
      citationAccuracy: average(items.map((i) => i.judgment?.citationAccuracy)),
      refusalAccuracy: average(items.map((i) => i.judgment && !i.evidence.length ? Number(i.judgment.refused) : undefined)),
    });

    const groups = Map.groupBy(itemResults, (item) => item.category);
    const summary = {
      ...summarizeItems(itemResults),
      byCategory: Object.fromEntries(Array.from(groups, ([category, items]) => [category, summarizeItems(items)])),
      latencyMs: latency(itemResults.map((item) => item.latencyMs)),
    };

    const { model, namespace, promptVersion, systemPrompt } = itemResults[0];
    if (itemResults.some((item) => item.promptVersion !== promptVersion || item.systemPrompt !== systemPrompt)) {
      return yield* Effect.fail("Assistant prompt changed during the evaluation");
    }

    yield* Console.log(`${model} · ${namespace} · ${summary.searches?.toFixed(1)} searches/question · ${summary.failedSearches} failed`);
    for (const key of ["contextRecall", "answerCorrectness", "faithfulness", "citationAccuracy", "refusalAccuracy"] as const) {
      const value = summary[key];
      if (value !== undefined) yield* Console.log(key, percent(value));
    }
    yield* Console.log("Latency (ms)", summary.latencyMs);
    yield* save(
      { model, namespace, promptVersion, systemPrompt },
      summary,
      itemResults.map(({ promptVersion, systemPrompt, ...item }) => item),
    );
  }),
).pipe(Command.withDescription("Run the hosted assistant and score its searches and answers"));

Command.make("eval").pipe(
  Command.withSubcommands([retrieval, agent]),
  Command.run({ version: "1.0.0" }),
  Effect.provide(localState()),
  Effect.provide([BunServices.layer, FetchHttpClient.layer]),
  BunRuntime.runMain,
);
