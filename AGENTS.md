# lad2

A backend modelled with `@alchemy.run/domain`, hosted on Cloudflare Workers with alchemy. Use the
`alchemy-domain` skill when changing the model and `alchemy-ai` when adding agents.

- `packages/domain`: the pure model. Imports only `@alchemy.run/domain` and `effect`.
- `packages/server`: the Worker and adapters.
- `packages/web`: the Effect UI app, and the Worker that serves it and forwards `/api`.
- `alchemy.run.ts`: the stack.

Commands: `bun run dev`, `bun run test`, `bun run check`, `bun run smoke`.

## The web package

`packages/web/src` follows Effect UI's guide to project structure
(`node_modules/effect/ai-docs/src/90_ui/02_composition/70_project-structure.ts`):

- `components/`: the product's own UI, one component a file. Once a type has a service or query, its components move to a
  folder named after it, such as `session/components/LogIn.ts`.
- `components/ui/`: the design system, styled and free of the product: it imports nothing from outside its folder. It has
  shadcn/ui's components, `ai-elements/` for an agent's chat, and `lib/` for their helpers.
- `components/blocks/`: shadcn's sample pages and their sections, made of `ui/`, to take parts and ideas from. The product
  doesn't import them: copy what it needs into a component of its own. The guide has neither subfolder; they keep these
  files apart from the product's.
- `kit/`: only for headless components of our own, which own behaviour and no look. There are none yet: `effect/ui/kit`
  has the usual ones.
- `pages/`: one file per route. A page loads the data and draws components with it.
- `gallery/`: the design gallery at `/ui`. It isn't part of the product, and nothing in it is imported but by `App.ts`.
- Types live in `packages/domain`, so there is no `domain/` folder here.

Import with a relative path inside a folder (`./button.ts`), and with `#` and no extension across top-level folders
(`#components/ui/button`).

## Screens

The gallery at `/ui` is where screens are designed before they are wired to the model.

- Build a screen from `components/ui/`. Use the colors, radii and fonts of `src/style.css`, never a raw color. If a part
  is missing, add it there first, or to `components/` if it knows about the product.
- A screen is a function of plain data that sends the caller's messages. It loads nothing itself, so the gallery and
  the app draw the same screen.
- Put a new screen's states in a file in `src/gallery/examples`, such as `log-in.ts`, and list it in
  `src/gallery/screens.ts`. A flow is one entry whose states name their `step`. Give each step every
  state it can be in: the usual one, loading, empty, failed, and any other that the data brings about. Leave out what a
  click in the preview shows, such as a closed sidebar. A test mounts every state.
- Look at each state at phone, tablet and desktop width, in both themes. `/screens/<screen>/<step>/<state>`
  shows one alone.

# Learning more about Effect

This repository uses the Effect Typescript library.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md`
**completely**, and follow the links in the file when required.

If you need to learn more about particular Effect apis and concepts that the
guide doesn't cover, search through the source code in `node_modules/effect/src`.
