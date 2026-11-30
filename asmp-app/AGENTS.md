## Mobile-first UI (asmp-app)

When you add or change screens in this PWA:

1. **Frame** — Wrap full-screen flows in `PhoneFrame` (430px max, safe areas, rounded preview on `md+`).
2. **Horizontal padding** — Use `page-pad-x` (20px + notch) or `page-pad-x-loose` (24px) on auth/marketing. Do not hand-roll `px-5`/`px-6` unless there is a strong reason.
3. **Vertical** — Use `safe-top`, `safe-bottom-stack`, and reserve space above the tab bar: `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` in the tabs layout.
4. **Touch** — Primary actions and list rows: at least `min-h-[var(--space-touch)]` (44px). Reuse helpers from `lib/mobile-layout.ts`.
5. **Scroll** — Long step content uses `content-scroll` (flex child + `overscroll-behavior-y: contain`).
6. **Type** — Headings: `text-[clamp(...)]` where titles should scale on narrow devices; campus grids: `grid-cols-1 min-[360px]:grid-cols-2`.

Tokens live in `app/globals.css` (`--space-page-x`, `--app-max-width`, etc.).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
