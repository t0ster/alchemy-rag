# lad2

Ask questions about a shared PDF library. The assistant cites the pages it uses. Built with [Effect](https://effect.website/) and [Alchemy](https://alchemy.run/) on Cloudflare.

Workers serve the app, Durable Objects manage chat sessions, and R2 stores PDFs. Workflows coordinate extraction in Containers and indexing with Workers AI and Vectorize.

PDFs are split into page-aware chunks, embedded with BGE-M3 and indexed in Vectorize. Each search reranks 20 candidates down to five passages.

## Run

Requires Bun, Docker and an Alchemy profile with Cloudflare access.

```sh
bun install
cp -n .env.example .env
# Fill in .env before starting.
bun run dev
```

In another terminal, run `bun run ingest document.pdf`.

Open `/chat` on the dev site and sign in (codes are in `.alchemy/local/email`). Ask about the PDF, then hover over a numbered citation and select **Open PDF** to see the source page.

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
