# Alchemy RAG

A full-stack example of retrieval-augmented generation (RAG) with [Effect](https://effect.website/) and [Alchemy](https://alchemy.run/) on Cloudflare.

Ask a question about your PDFs. The assistant searches the library, cites the pages behind its answer, and tells you when the documents don’t cover the question.

https://github.com/user-attachments/assets/eda2ad1d-bbe9-4e40-a54a-d592e13ef7e2

- **Chat** — Stream replies, preview citations, and open the original PDF at the cited page. The [Effect UI frontend](packages/web/src/pages/Chat.ts) supports English and Ukrainian via [i18next](https://www.i18next.com/).
- **Retrieval** — Workers AI embeds passages with BGE-M3 and reranks the top 20 Vectorize matches. The assistant gets five passages per search and can search again.
- **Evals** — [100 questions across 30 NASA PDFs](docs/EVALS.md) test retrieval, answer quality, citations, and refusals.

## Quickstart

Requires Bun, Docker and an Alchemy profile with Cloudflare access.

```sh
bun install
cp -n .env.example .env
# Fill in .env before starting.
bun run dev
```

In another terminal, run `bun run ingest document.pdf`.

Open `/chat` on the dev site and sign in (codes are in `.alchemy/local/email`). Ask about the PDF, then hover over a numbered citation and select **Open PDF** to see the source page.

## Developing with coding agents

We built this example to see how much feedback a coding agent can get before running the app. Change the inputs to [`StartChat`](packages/domain/src/Chat/StartChat.command.ts) in Alchemy Domain and run `bun run check`. TypeScript points to any incompatible calls in the UI.

The same check covers Effect dependencies and Alchemy’s Cloudflare bindings. Run the [NASA benchmark](#nasa-benchmark) to measure how changes affect retrieval and answer quality.

## NASA benchmark

```sh
bun run ingest --corpus evals/nasa/v1/corpus.json
bun run eval retrieval
bun run eval agent
```

**Try it in `/chat`** with only the NASA corpus indexed.

1. Ask “How does Hubble take such sharp photos?” Open a citation to check the source.
2. Ask “How much material did OSIRIS-REx bring back from Bennu?” The library covers the planned sample size, so the assistant should say it can’t confirm the actual mass.

[Evaluation journal](docs/EVALS.md) · [Reports](evals/results/)
