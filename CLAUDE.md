# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev          # dev server on http://localhost:3000
npm run build
npm run lint
npx tsc --noEmit     # type check (no npm script for it)

npm run db:generate  # create a migration in drizzle/migrations from drizzle/schema.ts
npm run db:migrate   # apply migrations to the database in DATABASE_URL
npm run db:studio
```

There is no test framework set up.

The `db:*` commands read `.env.local` through `@next/env`, so `db:migrate` and `db:push` act on whatever database it points to (a hosted Supabase Postgres, not a local one). Schema changes are tracked as migrations: use `db:generate` then `db:migrate`; `db:push` bypasses the migration files.

## Architecture

A Korean contact form with an admin area on the Next.js App Router. The contact flow is `app/page.tsx` → `app/components/ContactForm.tsx` (client) → `POST /api/contact` (`app/api/contact/route.ts`) → Postgres via Drizzle, then an email notification to `CONTACT_TO` through the Resend REST API (plain `fetch`, no SDK).

- **The database is the source of truth; email is best-effort.** The route returns an error only if validation or the insert fails. A mail failure, or a missing `RESEND_API_KEY`/`CONTACT_TO`, is logged and the user still gets `{ ok: true }`. Don't treat a success response as proof that mail was sent.
- **API contract:** `{ ok: true }` or `{ ok: false, message }`. The form shows `message` to the user as is, so it must be user-facing Korean.
- **Admin (`app/admin`) is protected by one shared password (`ADMIN_PASSWORD`, HTTP Basic, any username); if it is unset, nobody gets in.** `proxy.ts` guards `/admin`, and the pages' data reads and every Server Action check `isAdminAuthorized` again, because actions can be called through other routes. Keep that check first in any new admin action or query. `/admin` lists inquiries and `/admin/[id]` edits or permanently deletes one, through the Server Actions in `app/admin/actions.ts`.
- **Field rules live in several places that must stay in sync:** the input attributes in `ContactForm.tsx` and `app/admin/[id]/InquiryEditor.tsx`, `LIMITS` and the regexes in `lib/inquiry.ts` (the server-side validation both flows share), and the column lengths in `drizzle/schema.ts` (which also needs a migration). Adding a field also means updating the text and HTML email bodies in `sendNotification`; escape user values in the HTML one with `escapeHtml`.
- **Get the database through `getDb()` in `lib/db.ts`.** It connects lazily so that builds work without `DATABASE_URL`, and caches the client on `globalThis` to survive hot reloads. Don't create a client at module scope. `prepare: false` is required by Supabase's transaction-mode pooler.

## Configuration

- Copy `.env.example` to `.env.local`. It documents the Resend and Supabase settings. Without `RESEND_FROM`, mail goes out from `onboarding@resend.dev`, which Resend only delivers to the account owner's own address.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, which change caching, data fetching and route segment config. Read `node_modules/next/dist/docs/app/guides/migrating-to-cache-components.md` before adding server-side data fetching or `export const dynamic`/`revalidate`/`runtime`.
- Tailwind v4 runs through the `@tailwindcss/turbopack` loader in `next.config.ts`; there is no PostCSS or Tailwind config file.
- The `@/*` import alias maps to the repo root.

## Conventions

UI text, code comments and log messages are in Korean. Commit messages are in English.
