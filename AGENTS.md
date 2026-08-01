# AGENTS.md

Guidance for AI coding assistants working in this repository.

## Commands

- Install dependencies: `bun install` (or `npm install`)
- Start the dev server: `bun run dev`
- Production build: `bun run build`
- Preview the production build: `bun run preview`
- Lint: `bun run lint`
- Type-check: `bunx tsc --noEmit`
- Format: `bun run format`

## Project structure

- `src/routes/` — TanStack Router file-based routes (`_authenticated/` requires login)
- `src/components/` — React components (`ui/` are shadcn-style primitives)
- `src/lib/` — client helpers: auth context, activity logging, file uploads
- `src/integrations/supabase/` — Supabase client + typed schema (`types.ts`)
- `supabase/migrations/` — SQL migrations; apply via the Supabase SQL Editor
- `nitro.config.ts` — build preset (Cloudflare Workers)

## Conventions

- Run `bun run build` and `bunx tsc --noEmit` after making changes
- Supabase access uses the publishable key + RLS; never add a service-role key to the client
- Do not commit `.env`; secrets live in the deployment platform's environment
