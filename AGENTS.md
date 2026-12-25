# lad2

A backend modelled with `@alchemy.run/domain`, hosted on Cloudflare Workers with alchemy. Use the
`alchemy-domain` skill when changing the model and `alchemy-ai` when adding agents.

- `packages/domain`: the pure model. Imports only `@alchemy.run/domain` and `effect`.
- `packages/server`: the Worker and adapters.
- `packages/web`: the Effect UI app, and the Worker that serves it and forwards `/api`.
- `alchemy.run.ts`: the stack.

Commands: `bun run dev`, `bun run test`, `bun run check`, `bun run smoke`.

## Screens

The gallery at `/ui` is where screens are designed before they are wired to the model.

- `packages/web/src/components/ui` has the components, `components/ai-elements` the parts of an agent's chat, and
  `components/blocks` the sections and whole screens made of them. Build a screen from these. Use the colors, radii
  and fonts of `src/style.css`, never a raw color. If a part is missing, add it to the right folder first.
- A block is a function of plain data that sends the caller's messages. It loads nothing itself, so the gallery and
  the app draw the same block.
- List a new block in `src/gallery/screens.ts` with each state it can be in: the usual one, loading,
  empty, failed, and any other that the data brings about. Leave out what a click in the preview shows, such as a closed
  sidebar. A test mounts every state.
- Look at each state at phone, tablet and desktop width, in both themes. `/view/<block>/<state>` shows one alone.

# Learning more about Effect

This repository uses the Effect Typescript library.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md`
**completely**, and follow the links in the file when required.

If you need to learn more about particular Effect apis and concepts that the
guide doesn't cover, search through the source code in `node_modules/effect/src`.
