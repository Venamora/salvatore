# Implementation Roadmap & Vibecoding Prompts (PHASES.md)
## Salvatore — 10 Micro-Phases Execution Guide

> **Status:** Draft v1.0  
> **Source Docs:** `docs/PRD.md` · `docs/DESIGN.md` · `docs/ARCHITECTURE.md`  
> **Workflow:** 1 Phase = 1 Focused Vibecoding Session = 1 Verified Git Commit.

---

## How to Use This Roadmap

1. **Execute strictly in order (Phase 0 → Phase 9).** Do not combine multiple phases into one prompt.
2. **Start a clean session per phase** (or compact context) and paste the **Copy-Paste Prompt** for that phase.
3. **Run every command in the Verification Checklist** before committing. Never move to the next phase with failing `typecheck`, `lint`, `test`, or `build`.
4. **Commit at the end of every phase** using the suggested commit message so you always have a clean rollback point.

### Overview Map

| Phase | Focus Area | Key Outcome |
| :---: | :--- | :--- |
| **Phase 0** | Scaffolding, PWA & Design Tokens | Runnable Next.js app with Liquid Glass CSS, Plus Jakarta Sans & Vitest |
| **Phase 1** | Neon PostgreSQL + Drizzle Schema | All 13 domain tables + Better Auth tables pushed to Neon Dev Branch |
| **Phase 2** | Better Auth (Google + Face ID + Whitelist) | Locked-down personal login + session/token/cron route guards |
| **Phase 3** | Floating Liquid Glass Shell & Privacy Mode | Signature 5-slot floating glass navbar with raised `+` orb & Hide Balance |
| **Phase 4** | Wallets, Manual Transactions & Home Dashboard | Atomic wallet accounting (Vitest verified), Apple Wallet carousel & Activity list |
| **Phase 5** | AI Quick Add (Gemini Flash) & iOS Shortcuts | Natural language transaction parser, 1-tap Preview Card & Shortcuts endpoint |
| **Phase 6** | Split Bill Engine & Vision Receipt Scan | Many-to-many split math (Vitest verified), camera scan & 4-step Split Wizard |
| **Phase 7** | Receivables, WA Copy & Public `/owe/[token]` | Full/partial settlements, WA formatter & standalone read-only public debt page |
| **Phase 8** | Budgets, Recurring Automation & Analytics | Semantic budgets, hybrid cron + lazy recurring (Vitest verified) & Recharts |
| **Phase 9** | Production Migration, Hardening & iPhone Deploy | Neon prod migration, Vercel live deploy & real iPhone Safari PWA sign-off |

---

## Phase 0 — Project Scaffolding, PWA Shell & Design Tokens

### Goal
Bootstrap the Next.js App Router project with TypeScript strict mode, Tailwind CSS, shadcn/ui, `Plus Jakarta Sans`, Liquid Glass CSS recipes, PWA metadata, and Vitest test runner.

### Prerequisites
- Node.js ≥ 22 & `npm` installed locally.
- Empty workspace containing `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/PHASES.md`.

### Deliverables
- Initialized Next.js App Router project (`src/` directory, TypeScript strict, Tailwind CSS, ESLint).
- Installed core dependencies: `lucide-react`, `framer-motion`, `@tanstack/react-query`, `zod`, `next-themes`, `clsx`, `tailwind-merge`, `vitest`.
- Configured `src/app/layout.tsx` (`Plus Jakarta Sans` via `next/font/google`, `viewport-fit=cover`, iOS PWA meta tags, `ThemeProvider`, `QueryProvider`, `<MotionConfig reducedMotion="user">`).
- Configured `src/app/globals.css` with all Light/Dark CSS tokens and `.glass-nav`, `.glass-fab`, `.glass-hero`, `.glass-sheet` recipes + `prefers-reduced-transparency` fallback from `docs/DESIGN.md`.
- Created `public/manifest.webmanifest`, minimal `public/sw.js`, placeholder app icons (`180x180`, `192x192`, `512x512`), `src/app/robots.ts`, `vercel.json`, `.env.example`, `vitest.config.ts`, `src/lib/motion.ts`, `src/lib/format.ts`, and `src/lib/api/response.ts`.

### Copy-Paste Prompt
```text
You are implementing Phase 0 of Salvatore. Read `docs/DESIGN.md` and `docs/ARCHITECTURE.md` first.

Scope for Phase 0 ONLY:
1. Initialize a Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + ESLint project in the workspace root using `npm` (preserve the existing `docs/` folder).
2. Install packages: `lucide-react`, `framer-motion`, `@tanstack/react-query`, `zod`, `next-themes`, `clsx`, `tailwind-merge`, `class-variance-authority`, and devDependencies: `vitest`, `@vitejs/plugin-react`, `tsx`. Initialize shadcn/ui primitives (`button`, `input`, `dialog`, `drawer` or sheet, `badge`, `sonner` toast).
3. Configure `src/app/layout.tsx` with `Plus Jakarta Sans` (weights 400–800, `--font-jakarta`), `viewport-fit=cover`, iOS standalone PWA meta tags (`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style="black-translucent"`, light/dark `theme-color`), `ThemeProvider`, `QueryClientProvider`, and `<MotionConfig reducedMotion="user">`.
4. Implement all Light/Dark CSS tokens and Liquid Glass utility classes (`.glass-nav`, `.glass-fab`, `.glass-hero`, `.glass-sheet`, plus `@media (prefers-reduced-transparency: reduce)` fallback) in `src/app/globals.css` exactly per `docs/DESIGN.md`.
5. Create `public/manifest.webmanifest`, minimal `public/sw.js` + client SW registration hook, clean SVG-generated PNG app icons (`180`, `192`, `512`) in `public/icons/`, `src/app/robots.ts` (disallow `/owe/` and `/api/`), `vercel.json` (daily cron `5 17 * * *` -> `/api/cron/recurring`), `.env.example`, `vitest.config.ts`, `src/lib/motion.ts`, `src/lib/format.ts` (IDR formatter with `tabular-nums` helper + `Asia/Jakarta` date utils), and `src/lib/api/response.ts`.
6. Add all `package.json` scripts from `docs/ARCHITECTURE.md` Section 10.1 (`dev`, `build`, `lint`, `typecheck`, `test`, `test:watch`, `db:push`, `db:generate`, `db:migrate`, `db:studio`).
7. Create a minimal starter `src/app/page.tsx` showcasing Light/Dark tokens and verifying the app compiles cleanly.

Do NOT implement database tables, authentication, API business logic, or feature screens yet. Run `npm run typecheck`, `npm run lint`, and `npm run build` at the end and fix any issues.
```

### Verification Checklist
- [ ] `npm run typecheck` passes with 0 errors.
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run build` succeeds cleanly.
- [ ] `npm run dev` serves `http://localhost:3000` with `Plus Jakarta Sans` loaded and `/manifest.webmanifest` + `/robots.txt` accessible.

### Suggested Git Commit
```bash
git init && git add . && git commit -m "chore: scaffold nextjs pwa shell, design tokens and tooling (phase 0)"
```

---

## Phase 1 — Database Schema (Neon Serverless Pool + Drizzle ORM) & Seed

### Goal
Define the complete relational schema in Drizzle ORM using Neon's WebSocket `Pool` driver (supporting interactive ACID `db.transaction()`), push it to a Neon Dev Branch, and create an idempotent category seeder.

### Prerequisites
- Phase 0 completed and green.
- A free **Neon PostgreSQL** project created with a `dev` branch and `DATABASE_URL` configured in `.env.local`.

### Deliverables
- Installed `drizzle-orm`, `@neondatabase/serverless`, `nanoid`, and devDependency `drizzle-kit`.
- `drizzle.config.ts` pointing to `src/lib/db/schema.ts` and `drizzle/` output dir.
- `src/lib/db/index.ts` using `Pool` + `drizzle-orm/neon-serverless` (NOT `neon-http`).
- `src/lib/db/schema.ts` containing all Better Auth tables (`users`, `sessions`, `accounts`, `verifications`, `passkeys`) + all 13 domain tables (`wallets`, `categories`, `transactions`, `contacts`, `payment_profiles`, `split_bills`, `split_bill_items`, `split_bill_item_assignments`, `receivables`, `receivable_payments`, `budgets`, `recurring_rules`, `api_tokens`) with Drizzle relations, enums, `bigint({ mode: "number" })`, FKs, unique constraints, and indexes from `docs/ARCHITECTURE.md`.
- `src/lib/db/seed.ts` exposing `seedDefaultCategoriesForUser(db, userId)` (idempotent via `onConflictDoNothing`).

### Copy-Paste Prompt
```text
You are implementing Phase 1 of Salvatore. Read `docs/ARCHITECTURE.md` Section 3 carefully before writing code.

Scope for Phase 1 ONLY:
1. Install `drizzle-orm`, `@neondatabase/serverless`, `nanoid`, `dotenv` and devDependency `drizzle-kit`.
2. Create `drizzle.config.ts` configured for PostgreSQL with schema `./src/lib/db/schema.ts` and out `./drizzle`.
3. Create `src/lib/db/index.ts` using `Pool` from `@neondatabase/serverless` and `drizzle` from `drizzle-orm/neon-serverless` (IMPORTANT: do NOT use `neon-http` because interactive `db.transaction()` is required).
4. Create `src/lib/db/schema.ts` implementing ALL tables, PostgreSQL enums, foreign keys, `bigint(..., { mode: "number" })` IDR columns, unique constraints, partial unique indexes (for `split_bill_item_assignments`), composite indexes, and Drizzle `relations(...)` exactly as specified in `docs/ARCHITECTURE.md` Section 3.3. Include Better Auth compatible tables (`users` with `defaultWalletId`, `sessions`, `accounts`, `verifications`, `passkeys`).
5. Create `src/lib/db/seed.ts` exporting an idempotent `seedDefaultCategoriesForUser(db, userId)` function with practical English expense categories (Food & Drink, Coffee, Transport, Groceries, Bills & Utilities, Shopping, Entertainment, Health, Transfer Fee, Other) and income categories (Salary, Freelance, Bonus, Investment, Other).
6. Do NOT implement auth routes, API endpoints, or UI screens yet. Run `npm run typecheck` and `npm run lint` to verify cleanly.
```

### Verification Checklist
- [ ] `npm run typecheck` passes with 0 errors.
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run db:push` succeeds against your Neon Dev Branch with no schema errors.
- [ ] Inspect tables in Neon Console or `npm run db:studio` — all domain & auth tables exist with proper constraints.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(db): add neon serverless pool, drizzle schema and category seed (phase 1)"
```

---

## Phase 2 — Authentication (Better Auth: Google OAuth + Passkey Face ID + Whitelist)

### Goal
Implement locked-down personal authentication using Better Auth with Google OAuth, Passkey (Face ID) support, strict `ALLOWED_EMAILS` server-side enforcement, and reusable API auth guards.

### Prerequisites
- Phase 1 completed & pushed to Neon Dev Branch.
- Google OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) with callback `http://localhost:3000/api/auth/callback/google` and `BETTER_AUTH_SECRET`, `ALLOWED_EMAILS` added to `.env.local`.

### Deliverables
- Installed `better-auth` and `@better-auth/passkey`.
- `src/lib/auth/auth.ts` (Drizzle adapter, Google OAuth, Passkey plugin, `ALLOWED_EMAILS` guard in `databaseHooks.user.create.before` & `session.create.before`, plus auto-calling `seedDefaultCategoriesForUser` on user creation).
- `src/lib/auth/auth-client.ts` (React client with `passkeyClient()`).
- `src/lib/auth/guards.ts` (`requireSession`, `requireApiToken` with SHA-256 hash lookup, `requireCronSecret` timing-safe check).
- `src/app/api/auth/[...all]/route.ts`.
- `src/app/(auth)/login/page.tsx` (Clean iOS Minimalist login page with "Continue with Google" + "Sign in with Face ID / Passkey", error feedback if email is not whitelisted).
- `src/app/(app)/layout.tsx` redirecting unauthenticated users to `/login`.

### Copy-Paste Prompt
```text
You are implementing Phase 2 of Salvatore. Read `docs/ARCHITECTURE.md` Section 5 and `docs/DESIGN.md` Section 2 & 3.

Scope for Phase 2 ONLY:
1. Install `better-auth` and `@better-auth/passkey`.
2. Implement `src/lib/auth/auth.ts` using `drizzleAdapter(db, { provider: "pg" })`, Google OAuth social provider, and the Passkey plugin. Enforce `ALLOWED_EMAILS` (comma-separated, case-insensitive) inside `databaseHooks.user.create.before` AND `databaseHooks.session.create.before` so non-whitelisted emails are strictly blocked. In `databaseHooks.user.create.after`, call `seedDefaultCategoriesForUser(db, user.id)`.
3. Implement `src/lib/auth/auth-client.ts` with `passkeyClient()`.
4. Implement `src/lib/auth/guards.ts` exporting:
   - `requireSession(request)` -> returns `{ user }` or throws/returns 401 JSON error
   - `requireApiToken(request)` -> SHA-256 hashes Bearer token, looks up active `api_tokens` row, updates `lastUsedAt`, returns `{ user }`
   - `requireCronSecret(request)` -> timing-safe comparison against `CRON_SECRET`
5. Create `src/app/api/auth/[...all]/route.ts`.
6. Create a Clean iOS Minimalist `src/app/(auth)/login/page.tsx` (centered Liquid Glass card over subtle Ocean Blue radial glow, Salvatore mark, "Continue with Google" primary button, "Sign in with Passkey / Face ID" secondary button, and clean error banner for unauthorized emails).
7. Create `src/app/(app)/layout.tsx` that validates the server session and redirects unauthenticated visitors to `/login`, plus a temporary authenticated placeholder `src/app/(app)/page.tsx` with a Sign Out button to verify login end-to-end.

Do NOT build the full navbar, dashboard widgets, or financial CRUD APIs yet. Run `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Visiting `/` while logged out redirects to `/login`.
- [ ] Logging in with a whitelisted Google email succeeds, lands on `/`, and auto-seeds default categories in Neon.
- [ ] Logging in with a non-whitelisted email is blocked cleanly.
- [ ] Signing out works and returns to `/login`.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(auth): add better auth with google oauth, passkey and email whitelist (phase 2)"
```

---

## Phase 3 — Floating Liquid Glass Shell, Privacy Mode & Navigation Architecture

### Goal
Build the signature **Floating Liquid Glass Bottom Navbar** (5 slots, icon-only, Framer Motion `layoutId="navLens"`, raised Ocean Blue Liquid Glass `+` orb), global **Hide Balance** Privacy Mode, Quick Action Bottom Sheet shell, and routed placeholder pages so the entire iOS PWA navigation feels native before wiring domain data.

### Prerequisites
- Phase 2 completed and login working.

### Deliverables
- `src/components/layout/floating-glass-nav.tsx` matching `docs/DESIGN.md` Section 6 to the pixel (detached floating capsule `h-[62px] rounded-full glass-nav`, `bottom-[calc(12px+env(safe-area-inset-bottom))]`, 5 icon-only slots with `aria-label`, Lucide `strokeWidth={1.75}`, Framer Motion `layoutId="navLens"`, raised `-translate-y-3.5` `54×54px` `.glass-fab` `+` orb).
- `src/hooks/use-privacy-mode.tsx` (`PrivacyProvider` + `usePrivacyMode`, persisted in `localStorage` key `salvatore:hide-balance`) & `src/components/layout/privacy-toggle.tsx` (`Eye` / `EyeOff` glass pill) + `<MoneyText />` component with blur-fade mask transition (`Rp ••••••`).
- `src/hooks/use-quick-add-sheet.tsx` + `src/components/quick-add/quick-action-sheet.tsx` (iOS bottom sheet with 3 segmented tabs: `AI Quick`, `Scan Receipt`, `Manual` — placeholder tab bodies for now).
- `src/lib/api/client.ts` (typed fetch wrapper) & `src/lib/api/query-keys.ts` (TanStack Query key factory).
- Authenticated shell pages with proper safe-area & `pb-[calc(116px+env(safe-area-inset-bottom))]` scroll clearance: `/(app)/page.tsx` (Home), `/(app)/activity/page.tsx`, `/(app)/receivables/page.tsx`, `/(app)/plan/page.tsx`.

### Copy-Paste Prompt
```text
You are implementing Phase 3 of Salvatore. Read `docs/DESIGN.md` Sections 1–6 & 8 carefully.

Scope for Phase 3 ONLY:
1. Build `src/components/layout/floating-glass-nav.tsx` strictly matching `docs/DESIGN.md` Section 6:
   - Single floating Liquid Glass capsule (`h-[62px] rounded-full glass-nav`), detached from bottom (`fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[400px]`).
   - 5 equal grid slots, ICON-ONLY (NO text labels), mandatory `aria-label` and `aria-current="page"`.
   - Slots: Home (`/`), ReceiptText (`/activity`), Center Elevated Plus Orb (`+` trigger), Users (`/receivables`), PieChart (`/plan`). All Lucide icons `strokeWidth={1.75}` (`size={22}`), except center Plus (`size={25}`, `strokeWidth={2.2}`).
   - Center `+` button: `h-[54px] w-[54px] rounded-full glass-fab -translate-y-3.5` proportionally protruding above the capsule top rim with tactile Framer Motion `whileTap={{ scale: 0.91 }}`.
   - Active tab indicator: Framer Motion `layoutId="navLens"` soft frosted circle behind the active icon with Ocean Blue tint.
2. Build `src/hooks/use-privacy-mode.tsx` (`localStorage` key `salvatore:hide-balance`), `src/components/layout/privacy-toggle.tsx`, and `src/components/ui/money-text.tsx` (formats IDR with `tabular-nums`, smoothly masks to `Rp ••••••` when hidden without layout shift).
3. Build `src/hooks/use-quick-add-sheet.tsx` and `src/components/quick-add/quick-action-sheet.tsx` (swipeable iOS bottom sheet `.glass-sheet rounded-t-[28px]` with segmented tabs: `AI Quick`, `Scan Receipt`, `Manual` containing clean placeholder panels).
4. Wire `PrivacyProvider`, `QuickAddSheetProvider`, `FloatingGlassNav`, and bottom scroll clearance (`pb-[calc(116px+env(safe-area-inset-bottom))]`) into `src/app/(app)/layout.tsx`.
5. Create clean shell pages for `/`, `/activity`, `/receivables`, and `/plan` (with top safe-area header + PrivacyToggle) plus `src/lib/api/client.ts` and `src/lib/api/query-keys.ts`.

Do NOT implement financial CRUD APIs or AI calls yet. Run `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Test in Chrome/Safari mobile viewport (`390×844` iPhone 15/16) in BOTH Light Mode and Dark Mode:
  - Floating glass pill hovers cleanly above bottom edge with specular rim highlight and blur.
  - Center `+` orb sits proportionally raised above top rim and opens the bottom sheet smoothly.
  - Switching tabs slides `navLens` with spring physics; navbar has zero text labels.
  - Clicking Privacy Eye icon toggles `<MoneyText />` between `Rp 24.850.000` and `Rp ••••••` and persists across reload.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(ui): add floating liquid glass navbar, privacy mode and app shell (phase 3)"
```

---

## Phase 4 — Wallets, Atomic Accounting, Manual Transactions & Home Dashboard

### Goal
Deliver the complete core money-tracking loop: atomic wallet balance accounting (unit-tested with Vitest), Wallets & Transactions CRUD APIs (Expense, Income, Transfer), the Apple Wallet-style Home Dashboard, Manual Quick Add form, and daily-grouped Activity list.

### Prerequisites
- Phase 3 completed and verified.

### Deliverables
- `src/lib/validation/finance.ts` (Zod schemas for wallets, transactions, transfers).
- `src/lib/domain/wallet-accounting.ts` (delta matrix, edit/delete reversal math, `reconcileWalletBalance`) + `src/lib/domain/__tests__/wallet-accounting.test.ts` (passing Vitest suite).
- API routes: `/api/wallets`, `/api/wallets/[id]`, `/api/categories`, `/api/transactions`, `/api/transactions/[id]`, `/api/dashboard`.
- TanStack Query hooks: `useDashboard`, `useWallets`, `useCategories`, `useTransactions` with cache invalidation matrix.
- **Home Dashboard (`/`):** Hero Net Worth Liquid Glass card (over subtle Ocean Blue radial glow), horizontal Apple Wallet Card Carousel (`snap-x`) + Add/Edit Wallet sheet, 2-col Monthly Cashflow cards (`Income` & `Personal Spend`), Active Receivables callout strip, Recent 5 Activity card.
- **Manual Tab** inside Quick Action Sheet (`Expense | Income | Transfer` with optional `transferFee`).
- **Activity Page (`/activity`):** Month switcher, search bar, wallet/category/type filters, daily-grouped transaction cards with tap-to-edit/delete drawer.

### Copy-Paste Prompt
```text
You are implementing Phase 4 of Salvatore. Read `docs/PRD.md` (F1), `docs/DESIGN.md` (Sections 2.2, 7.1, 7.2, 7.4), and `docs/ARCHITECTURE.md` (Sections 4.1, 6, 8).

Scope for Phase 4 ONLY:
1. Create `src/lib/validation/finance.ts` with Zod schemas for wallet create/update and transaction create/update (`expense`, `income`, `transfer` with optional `transferFee`).
2. Implement `src/lib/domain/wallet-accounting.ts` with pure balance delta calculators (create, edit reversal + re-apply including wallet change, delete reversal) and `reconcileWalletBalance(tx, walletId)`. Write comprehensive Vitest unit tests in `src/lib/domain/__tests__/wallet-accounting.test.ts`.
3. Implement authenticated REST Route Handlers (using `requireSession` + `db.transaction()` for all balance mutations):
   - `GET/POST /api/wallets` and `PATCH/DELETE /api/wallets/[id]`
   - `GET /api/categories`
   - `GET/POST /api/transactions` and `PATCH/DELETE /api/transactions/[id]` (block deleting a split-bill transaction that has `receivable_payments` with `409 CONFLICT`)
   - `GET /api/dashboard?month=YYYY-MM`
4. Create TanStack Query hooks in `src/hooks/` with proper invalidation rules per `docs/ARCHITECTURE.md` Section 8.2.
5. Build the complete Home Dashboard (`src/app/(app)/page.tsx`):
   - Hero Net Worth `.glass-hero` card over soft Ocean Blue radial aura + Hide Balance support
   - Horizontal Apple Wallet Card Carousel (`210x124px rounded-3xl`, 6 curated presets) + Add/Edit Wallet bottom sheet
   - 2-col Monthly Cashflow cards (`Income` + `Personal Spend`)
   - Conditional Receivables callout strip + Recent 5 Activity card
6. Wire the `Manual` tab inside `QuickActionSheet` (`Expense | Income | Transfer`) and build the Transactions list view on `/activity` (month switcher, search, filters, daily grouping, edit/delete drawer).

Do NOT implement AI parsing, receipt scanning, split bills, receivables UI, budgets, or recurring rules yet. Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run test` passes all `wallet-accounting.test.ts` cases.
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Manual test: Create 2 wallets (BCA Rp1.000.000, GoPay Rp200.000) → record Rp50.000 expense on GoPay (balance becomes Rp150.000) → transfer Rp100.000 BCA → GoPay with Rp2.500 fee (BCA = Rp897.500, GoPay = Rp250.000, Personal Spend = Rp52.500, Income = Rp0) → edit & delete transaction verifies balance accurately reverts.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(core): add atomic wallet accounting, transactions api and home dashboard (phase 4)"
```

---

## Phase 5 — AI Quick Add (Gemini Flash) & iOS Shortcuts Integration

### Goal
Bring the signature low-friction entry experience to life: natural-language parsing (`"28 rb kopi kenangan tadi jam 2"`) powered by `@google/genai` behind `AIService`, 1-tap Confirmation/Edit Preview Card, graceful manual fallback, and the Personal API Token + iOS Shortcuts endpoint.

### Prerequisites
- Phase 4 completed and verified.
- `GEMINI_API_KEY` & `GEMINI_MODEL` configured in `.env.local` (from Google AI Studio).

### Deliverables
- Installed `@google/genai`.
- `src/lib/ai/ai-service.ts`, `src/lib/ai/prompts.ts`, `src/lib/ai/gemini-provider.ts` implementing `parseTransactionText` with Gemini Structured JSON Schema + Zod validation + clean error taxonomy (`RATE_LIMITED`, `AI_UNAVAILABLE`).
- `POST /api/ai/parse-text` (injects `Asia/Jakarta` `nowIsoWib`, user's wallets, default wallet, and categories).
- `GET/POST /api/api-tokens` & `DELETE /api/api-tokens/[id]` (generates plaintext token once, stores SHA-256 hash).
- `POST /api/shortcuts/quick-add` (authenticated via `requireApiToken`, supports `autoSave: true`, returns concise iPhone notification summary string).
- **✨ AI Quick** default tab in `QuickActionSheet` with 1-tap Confirmation/Edit Preview Card (editable merchant, amount, wallet, category, date/time) + fallback button to Manual tab preserving user text.
- **iOS Shortcuts Setup** section on `/plan` (token list, generate/copy once, revoke, and 4-step Apple Shortcuts instructions).

### Copy-Paste Prompt
```text
You are implementing Phase 5 of Salvatore. Read `docs/PRD.md` (F2, F7), `docs/DESIGN.md` (Section 7.2), and `docs/ARCHITECTURE.md` (Sections 5.2, 6.2, 7).

Scope for Phase 5 ONLY:
1. Install `@google/genai`.
2. Build the AI abstraction layer:
   - `src/lib/ai/ai-service.ts` (`AIService` interface + `getAIService()` factory)
   - `src/lib/ai/prompts.ts` (bilingual Indonesian/English/mixed prompt + JSON Schema for `parseTransactionText`; handle slang like `28 rb`, `150k`, `1.5jt`, relative WIB times like `tadi jam 2`, `kemarin malam`, and wallet/category matching)
   - `src/lib/ai/gemini-provider.ts` (`GeminiAIService` using `@google/genai` + `process.env.GEMINI_MODEL` + strict Zod re-validation + mapping 429 to `RATE_LIMITED` and timeouts/5xx to `AI_UNAVAILABLE`)
3. Implement `POST /api/ai/parse-text` (authenticated via `requireSession`, loads user's wallets & categories + `Asia/Jakarta` current ISO time).
4. Implement Personal API Tokens & Shortcuts endpoints:
   - `GET/POST /api/api-tokens` (returns plaintext token once, stores SHA-256 `tokenHash`) & `DELETE /api/api-tokens/[id]` (soft-revoke via `revokedAt`)
   - `POST /api/shortcuts/quick-add` (uses `requireApiToken`, parses text via `AIService`, when `autoSave !== false` and `confidence !== "low"` atomically creates the transaction & updates wallet balance, returns `{ saved, summaryText, transaction?, draft? }`)
5. Wire the `AI Quick` tab (default tab) in `QuickActionSheet` with loading shimmer, interactive **1-Tap Confirmation/Edit Preview Card**, confidence badge, and seamless fallback to the `Manual` tab if AI fails/rate-limits.
6. Add the **iOS Shortcuts** token management & 4-step setup guide card to `/plan` (Settings section).

Do NOT implement receipt scanning or split bills yet. Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] In `QuickActionSheet` → `AI Quick`, typing `"28 rb kopi kenangan tadi jam 2"` returns accurate amount `28000`, merchant `Kopi Kenangan`, WIB `14:00`, matched category/wallet, and saves cleanly in 1 tap.
- [ ] Generate a Personal API Token in `/plan`, test `curl -X POST http://localhost:3000/api/shortcuts/quick-add -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"text":"kopi 25k"}'` → transaction is saved and summary text returned.
- [ ] Revoking the token immediately returns `401 UNAUTHORIZED`.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(ai): add gemini quick-add parser, preview card and ios shortcuts api (phase 5)"
```

---

## Phase 6 — Deterministic Split Bill Engine, Vision Receipt Scan & 4-Step Wizard

### Goal
Implement the core differentiating feature: 100% deterministic **many-to-many** Split Bill math engine (unit-tested), client-side photo compression + Vision LLM receipt extraction (zero image storage), atomic Split Bill persistence (`cashAmount` vs `personalAmount` + auto receivables), and the 4-step iOS Split Bill Wizard.

### Prerequisites
- Phase 5 completed and Gemini API working.

### Deliverables
- Installed `browser-image-compression`.
- `src/lib/domain/split-bill-engine.ts` (many-to-many item sharing, even split, proportional tax/service/discount, Largest-Remainder exact Rupiah rounding, checksum validation) + `src/lib/domain/__tests__/split-bill-engine.test.ts` (passing comprehensive Vitest suite).
- Extended `GeminiAIService` with `scanReceiptImage` (Vision structured JSON, zero persistence) + `POST /api/ai/scan-receipt`.
- `GET/POST /api/contacts` (generates 21+ char cryptographic `shareToken` via `nanoid`).
- `POST /api/split-bills` & `GET/DELETE /api/split-bills/[id]` (re-runs deterministic engine server-side, atomic DB transaction updating payer wallet by `totalAmount`, recording `personalAmount = ownerShareAmount`, saving items & many-to-many assignments, and auto-creating `receivables` per friend).
- **4-Step Interactive Split Bill Wizard** triggered from `Scan Receipt` tab (Step 1 Verify Items + Checksum Guard → Step 2 Mode & Contacts + inline `+ New Person` → Step 3 Tap-to-Assign Many-to-Many chips with `Shared ÷N` & `All` → Step 4 Final Review, Payer Wallet & Save).

### Copy-Paste Prompt
```text
You are implementing Phase 6 of Salvatore. Read `docs/PRD.md` (F3), `docs/DESIGN.md` (Section 7.3), and `docs/ARCHITECTURE.md` (Sections 4.2, 6.2, 7.2).

Scope for Phase 6 ONLY:
1. Install `browser-image-compression`.
2. Implement `src/lib/domain/split-bill-engine.ts` as a pure deterministic module strictly matching `docs/ARCHITECTURE.md` Section 4.2:
   - Supports `mode: "itemized"` (many-to-many: 1 person can take many items, 1 item can be shared by many people) and `mode: "even"`.
   - Proportional distribution of `taxAmount`, `serviceAmount`, and `discountAmount`.
   - Exact Rupiah **Largest-Remainder Rounding** guaranteeing `sum(breakdowns.finalAmount) === calculatedTotal`.
   - Checksum diff calculation against `expectedTotal`.
   - Write exhaustive Vitest unit tests in `src/lib/domain/__tests__/split-bill-engine.test.ts` covering non-divisible shares (e.g. ÷3, ÷7), combined tax+service+discount, even split, and zero-tax edge cases.
3. Extend `src/lib/ai/` (`prompts.ts`, `gemini-provider.ts`) with `scanReceiptImage` (inline base64 JPEG/PNG/WebP -> structured receipt JSON validated via Zod; never write image to disk/storage). Create `POST /api/ai/scan-receipt`.
4. Implement `GET/POST /api/contacts` (auto-generating 21-char URL-safe `shareToken` via `nanoid`) and `POST /api/split-bills` + `GET/DELETE /api/split-bills/[id]` (server-side re-calculation via `split-bill-engine`, atomic `db.transaction()` updating wallet by `-totalAmount`, inserting `transactions` with `personalAmount = ownerShareAmount`, `split_bills`, `split_bill_items`, `split_bill_item_assignments`, and `receivables` for every friend with `finalAmount > 0`).
5. Wire the `Scan Receipt` tab in `QuickActionSheet` (camera `capture="environment"` + library picker + client compression `maxWidthOrHeight: 1600, maxSizeMB: 0.35`) into the 4-step **Split Bill Wizard** (`src/components/split-bill/`):
   - Step 1: Editable items + tax/service/discount + green/amber Checksum Guard
   - Step 2: `By Item` vs `Even Split` + Contact chips + inline `+ New Person`
   - Step 3: Many-to-Many Tap-to-Assign cards with `All` shortcut & live `Shared ÷N · Rp X/ea` pill + unassigned counter
   - Step 4: Final per-person breakdown, payer wallet & category selector, `Save Split Bill` button (with clean post-save confirmation).

Do NOT build the full Receivables management tab or Public `/owe/[token]` page yet (Phase 7). Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run test` passes all `split-bill-engine.test.ts` and `wallet-accounting.test.ts` cases.
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Upload a real restaurant receipt photo: client compresses to ~300KB, Gemini extracts items/tax/service accurately, checksum badge renders.
- [ ] Assign 1 shared item to 3 people + individual items → verify sum of all shares equals exact receipt total → save → check Neon DB: wallet deducted by full total, `personal_amount` equals owner's share only, and friend `receivables` rows created automatically.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(split-bill): add deterministic split engine, vision receipt ocr and 4-step wizard (phase 6)"
```

---

## Phase 7 — Receivables, Settlement, WA Bill Copy & Public Shareable Link (`/owe/[token]`)

### Goal
Complete the receivables & collection loop: Receivables dashboard, full/partial settlement into chosen wallets (without inflating Income), Payment Profiles settings, WhatsApp bill copy formatter, and the **standalone read-only Public Debt Page (`/owe/[token]`)**.

### Prerequisites
- Phase 6 completed and verified.

### Deliverables
- `src/lib/domain/wa-formatter.ts` (generates clean WhatsApp bill message with itemized breakdown, `Shared ÷N`, proportional tax/service, total open balance, payment profile, and `/owe/[token]` link).
- APIs:
  - `GET/POST /api/payment-profiles` & `PATCH/DELETE /api/payment-profiles/[id]`
  - `GET/POST /api/receivables` (grouped by contact + individual bills)
  - `POST /api/receivables/[id]/settle` (atomic full/partial payment → credits chosen wallet, inserts `type: 'receivable_settlement'` tx with `personalAmount: 0`, updates `amountPaid` & `status`)
  - `PATCH /api/contacts/[id]/share-token` (`toggle` enable/disable or `rotate` token)
  - `GET /api/public/owe/[token]` (strictly sanitized DTO allow-list, returns `404` when invalid/disabled, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`)
- **Receivables Page (`/receivables`):** Total Owed hero, Contacts list, Contact Detail drawer (Unpaid & Settled bills, **Record Payment** sheet, **Copy WA**, **Share Link** copy/toggle/rotate).
- Upgrade Split Bill Phase 6 Success Sheet to include per-friend **Copy WA** & **Copy Link** buttons directly after saving a split bill.
- **Payment Profiles** manager card inside `/plan` (Settings).
- **Standalone Public Debt Page (`/owe/[token]`):** No bottom navbar, `robots: { index: false, follow: false }`, friendly personalized greeting, Balance Due glass card, Transfer To card with 1-tap Copy Account Number, and expandable itemized bills with `Shared ÷N` & proportional tax/service breakdown.

### Copy-Paste Prompt
```text
You are implementing Phase 7 of Salvatore. Read `docs/PRD.md` (F4), `docs/DESIGN.md` (Sections 7.5, 7.6), and `docs/ARCHITECTURE.md` (Sections 5.2, 6.2).

Scope for Phase 7 ONLY:
1. Create `src/lib/domain/wa-formatter.ts` formatting a clean WhatsApp bill breakdown (items with `shared ÷N` label, proportional tax/service, bill total, total open balance with owner, owner's default payment profile, and full `/owe/[token]` URL).
2. Implement authenticated API routes:
   - `GET/POST /api/payment-profiles` & `PATCH/DELETE /api/payment-profiles/[id]`
   - `GET/POST /api/receivables` (returns summary + contacts grouped with unpaid/partial/paid receivables and bill item details)
   - `POST /api/receivables/[id]/settle` (validates `0 < amount <= remaining`, runs atomic `db.transaction()` to credit destination wallet, insert `receivable_settlement` transaction with `personalAmount = 0`, insert `receivable_payments`, and update `amountPaid` + `status` to `partial` or `paid`)
   - `PATCH /api/contacts/[id]/share-token` (`{ action: "toggle", enabled }` or `{ action: "rotate" }`)
3. Implement public read-only API `GET /api/public/owe/[token]`:
   - Lookup `contacts` by `shareToken` with `shareEnabled = true`; return `404` otherwise.
   - Set headers `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.
   - Strictly return ONLY sanitized DTO (`ownerName`, `contactName`, `paymentProfiles[]`, `totalRemaining`, `openBills[]` with itemized breakdown for that contact only, `recentSettled[]`). NEVER expose wallet balances, other contacts, or private transactions.
4. Build the **Receivables Page** (`src/app/(app)/receivables/page.tsx`) with Total Owed summary, Contact rows, Contact Detail sheet, Record Payment sheet (full/partial + wallet picker), Copy WA button, and Share Link management (copy, toggle, rotate). Also wire per-friend Copy WA & Copy Link buttons into the Split Bill Success Sheet.
5. Add **Payment Profiles** CRUD card to `/plan` (Settings).
6. Build the standalone **Public Debt Page** (`src/app/owe/[token]/page.tsx`) with `metadata = { robots: { index: false, follow: false } }`, NO bottom navbar, Liquid Glass balance card, 1-tap Copy Account Number card, and expandable itemized bills showing `Shared ÷N` & tax/service shares.

Do NOT implement Budgets, Recurring rules, or Analytics charts yet (Phase 8). Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Open `/owe/<shareToken>` in an **Incognito browser window** (no login): page renders friend's exact unpaid bills, `Shared ÷N` tags, proportional tax/service, and 1-tap Copy bank number.
- [ ] Verify network JSON of `/api/public/owe/<token>` leaks ZERO wallet balances or other contacts' data.
- [ ] Toggle `shareEnabled = false` or rotate token → old URL immediately returns `404`.
- [ ] Record a partial payment (`Rp50.000` into GoPay) → status changes to `Partial`, GoPay balance increases `+Rp50.000`, Monthly Income on Home stays unchanged, and `/owe/<token>` reflects updated remaining balance.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(receivables): add settlements, wa bill formatter and public /owe/[token] page (phase 7)"
```

---

## Phase 8 — Monthly Budgets, Recurring Automation & Analytics Charts

### Goal
Complete the remaining MVP features: Monthly Category Budgets (using `personal_amount`), Hybrid Recurring Transactions (Vercel Daily Cron + Lazy Catch-up, unit-tested), Analytics charts on `/activity`, and full Settings polish (Passkey/Face ID registration + Appearance switcher).

### Prerequisites
- Phase 7 completed and verified.
- `CRON_SECRET` added to `.env.local`.

### Deliverables
- Installed `recharts`.
- `src/lib/domain/recurring-engine.ts` (Asia/Jakarta date math, end-of-month clamping `min(dayOfMonth, daysInMonth)`, idempotent `recurringRunKey`, `materializeDueRecurringForUser`, `materializeAllDueRecurring`) + `src/lib/domain/__tests__/recurring-engine.test.ts` (passing Vitest suite).
- APIs:
  - `GET/PUT /api/budgets?month=YYYY-MM` (computes live `spentAmount` from `SUM(transactions.personal_amount)` where `type = 'expense'`)
  - `GET/POST /api/recurring` & `PATCH/DELETE /api/recurring/[id]`
  - `GET /api/cron/recurring` (protected by `requireCronSecret`)
  - Hook lazy catch-up `materializeDueRecurringForUser(user.id)` inside `GET /api/dashboard` (fast guard when due rules exist).
- **Plan Page (`/plan`):** Complete Monthly Budgets section (animated progress bars with `<80%` blue/green, `80–99%` amber, `≥100%` red), Recurring Transactions CRUD & active toggle, plus Settings group (Payment Profiles, iOS Shortcuts, Appearance `System | Light | Dark`, Privacy Default, **Register Face ID Passkey** button, Sign Out).
- **Analytics View** inside `/activity` (`Transactions | Analytics` segmented toggle): Recharts Spending by Category Donut Chart + 6-Month Income vs Personal Spend Bar Chart.

### Copy-Paste Prompt
```text
You are implementing Phase 8 of Salvatore. Read `docs/PRD.md` (F5, F6), `docs/DESIGN.md` (Sections 7.4, 7.7), and `docs/ARCHITECTURE.md` (Sections 4.3, 6.2, 10.2).

Scope for Phase 8 ONLY:
1. Install `recharts`.
2. Implement `src/lib/domain/recurring-engine.ts` with `Asia/Jakarta` date arithmetic, end-of-month clamping (`dayOfMonth = 31` -> Feb 28/29, Apr 30), idempotent `recurringRunKey = "${ruleId}:${YYYY-MM-DD}"` with `ON CONFLICT DO NOTHING`, and atomic wallet balance updates. Write Vitest unit tests in `src/lib/domain/__tests__/recurring-engine.test.ts` covering leap years, month-end clamping, and multi-day catch-up idempotency.
3. Implement API routes:
   - `GET/PUT /api/budgets?month=YYYY-MM` (spent calculation MUST use `SUM(personal_amount)` on `expense` transactions so split-bill reimbursements never inflate budgets)
   - `GET/POST /api/recurring` & `PATCH/DELETE /api/recurring/[id]`
   - `GET /api/cron/recurring` (guarded by `requireCronSecret`)
   - Add fast lazy catch-up trigger (`materializeDueRecurringForUser`) inside `GET /api/dashboard`.
4. Complete `src/app/(app)/plan/page.tsx`:
   - Monthly Budgets section with Add/Edit budget sheet and semantic progress bars (`<80%`, `80-99%` amber warning, `>=100%` red alert)
   - Recurring Transactions section with Add/Edit sheet & active toggle
   - Settings group: Appearance selector (`System | Light | Dark`), Passkey / Face ID registration (`authClient.passkey.addPasskey()`), Payment Profiles, iOS Shortcuts, and Sign Out.
5. Add the `Analytics` tab inside `src/app/(app)/activity/page.tsx` using Recharts:
   - Spending by Category Donut Chart (based on `personal_amount`) + tabular-nums legend
   - 6-Month Income vs Personal Spend Bar Chart (respects Privacy Hide Balance mode).

Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
```

### Verification Checklist
- [ ] `npm run test` passes ALL 3 unit test suites (`wallet-accounting`, `split-bill-engine`, `recurring-engine`).
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- [ ] Set a Food & Drink budget → verify split bill only counts `personal_amount` toward budget progress bar.
- [ ] Create a recurring rule with `nextRunDate = yesterday` → refresh Home dashboard → transaction auto-materializes once; hit `/api/cron/recurring` twice with `CRON_SECRET` → zero duplicate transactions created.
- [ ] Analytics Donut & Bar charts render cleanly in both Light & Dark mode and respect Hide Balance mode.

### Suggested Git Commit
```bash
git add . && git commit -m "feat(plan): add budgets, hybrid recurring engine, analytics charts and passkey settings (phase 8)"
```

---

## Phase 9 — Hardening, Production Migration & iPhone PWA Deployment

### Goal
Generate production SQL migrations, deploy to Vercel + Neon Production Branch, harden edge cases & iOS PWA polish, and verify every flow on a real iPhone via Safari *Add to Home Screen*.

### Prerequisites
- Phases 0–8 completed and all tests green.
- Vercel account connected to GitHub repo; Neon `main` production branch ready; Google Cloud OAuth authorized redirect URI updated with production Vercel domain (`https://<your-domain>/api/auth/callback/google`).

### Deliverables
- Generated production migration files in `drizzle/` via `npm run db:generate` and applied to Neon `main` branch via `npm run db:migrate`.
- Verified `next.config.ts` security headers, PWA manifest & `apple-touch-icon.png` rendering on iOS, `robots.txt` blocking `/owe/` and `/api/`.
- Full UI/UX polish pass across `375px` (iPhone SE), `390px–430px` (iPhone Pro / Pro Max), and Desktop viewports in both Light & Dark Mode.
- Production Vercel deployment with all `.env` variables & active Vercel Daily Cron.

### Copy-Paste Prompt
```text
You are implementing Phase 9 (Final Hardening & Production Readiness) of Salvatore. Read `docs/PRD.md` Section 8, `docs/DESIGN.md` Section 9, and `docs/ARCHITECTURE.md` Sections 3.2, 9, and 10.

Scope for Phase 9 ONLY:
1. Audit every API route for: missing `requireSession` / `userId` scoping, Zod error handling, proper HTTP status codes, and zero unintended data leaks in `/api/public/owe/[token]`.
2. Audit every screen for:
   - Bottom scroll clearance above the Floating Liquid Glass Navbar (`pb-[calc(116px+env(safe-area-inset-bottom))]`)
   - `tabular-nums` alignment and `Hide Balance` masking (`Rp ••••••`) on EVERY monetary value (including charts/tooltips)
   - Light & Dark mode contrast, `prefers-reduced-motion`, and `prefers-reduced-transparency` fallbacks
   - Clean loading skeletons & empty states (zero wallets, zero transactions, zero receivables, zero budgets)
3. Configure production security headers in `next.config.ts` and verify `public/manifest.webmanifest`, `public/icons/*`, and `src/app/robots.ts`.
4. Run `npm run db:generate` to produce clean production SQL migrations in `drizzle/`.
5. Run the complete quality suite: `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build` and resolve every warning or error.
6. Provide a concise production deployment checklist for Vercel env vars, Neon `main` branch migration (`npm run db:migrate`), Google OAuth production callback URI, and iPhone Safari PWA installation.
```

### Verification Checklist
- [ ] `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build` all pass with 0 errors.
- [ ] `drizzle/` migration applied cleanly to Neon `main` branch.
- [ ] Deployed to Vercel (`https://<your-app>.vercel.app`) with all production env vars & Cron active.
- [ ] **Real iPhone Sign-Off (Safari → Share → Add to Home Screen):**
  - Opens fullscreen standalone without Safari address bar.
  - Floating Liquid Glass Navbar & raised `+` orb look crisp in Light & Dark Mode above the iPhone home indicator.
  - Register & sign in with Face ID Passkey works.
  - Quick AI text entry, live camera Receipt Scan → Split Bill, Copy WA, Public `/owe/[token]` in friend's browser, Hide Balance toggle, and iOS Shortcut all work end-to-end!

### Suggested Git Commit
```bash
git add . && git commit -m "chore(release): harden security, polish pwa and add prod migrations (phase 9)"
```
