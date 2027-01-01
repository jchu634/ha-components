# HA Components AGENTS.MD

## Project Development

- Use PNPM as the package manager.
- The site uses Next.js App Router and Fumadocs. Edit documentation in `content/docs` and keep interactive examples in `components/docs` independent of a live Home Assistant instance.
- Do not edit README.md or AGENTS.md unless explicitly requested.
- Do not update documentation text unless explicitly requested.
- Releases roll forward nightly when there are new commits. Use dated releases and leave changelog entries to the maintainer unless asked to edit them.

### Registry

- Edit component sources in `components/ha-ui`, registry metadata in `registry.json` and base-specific overrides in `registry/variants`. Installed components use the consumer's shadcn primitives from `@/components/ui`. Keep site-only imports out of registry files.
- Support Base UI, Radix, UI SDK, React Aria and any other UI frameworks supported by shadCN. Check `scripts/registry-config.mjs` for style aliases. Generate `public/r` with `pnpm registry:build` instead of editing generated files.

## Checks

- Run `pnpm lint` for Biome checks and `pnpm build` to build the registry and docs.
- For registry changes, run `pnpm registry:build` followed by `pnpm registry:check`. The latter uses Playwright Chromium, mocked HA data and the upstream shadcn registry to check all four bases.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
