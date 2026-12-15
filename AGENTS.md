# AGENTS.md — Salvatore Engineering & Vibecoding Rules

This repository builds **Salvatore**, a personal iOS-first PWA Money Tracker & Smart Split-Bill app. Every AI agent working in this repository MUST follow these rules strictly.

---

## 1. Source of Truth (Read Before Editing)

Before writing code for any task or phase, consult the relevant specification in `docs/`:
- `docs/PRD.md` — Product scope, features, accounting behavior, and edge cases.
- `docs/DESIGN.md` — Visual tokens, `Plus Jakarta Sans` typography, Liquid Glass CSS recipes, Floating Navbar geometry, screen layouts, and motion rules.
- `docs/ARCHITECTURE.md` — Directory structure, Drizzle schema, Neon Pool driver, domain math contracts, auth/security guards, REST + Zod contracts, AI service layer, and Vitest suites.
- `docs/PHASES.md` — Ordered 10-phase micro-implementation roadmap (`Phase 0` → `Phase 9`) with deliverables and verification checklists.

---

## 2. Operating Protocol

1. **Zero Assumptions — Stop & Ask:**
   - If a requirement is 100% explicitly defined in `docs/`, verify scope against the active phase and execute cleanly.
   - If there is **any** gap, ambiguity, undocumented edge case, or conflict between docs, **STOP immediately and ask the user** before making decisions or writing code. Never invent features, packages, or schema changes.
2. **Strict 1-Phase Discipline:**
   - Implement **only** the phase explicitly requested by the user from `docs/PHASES.md`.
   - Do **not** prematurely scaffold tables, routes, APIs, or UI belonging to future phases unless explicitly instructed.
3. **Language Policy:**
   - Use **English** for everything: chat responses, explanations, code, comments, UI copy, and suggested git commit messages.
   - *(Exception: the Gemini AI transaction/receipt prompt explicitly parses Indonesian, English, and mixed user inputs such as `"28 rb kopi kenangan tadi jam 2"`.)*

---

## 3. Locked Tech Stack

Do not swap or introduce competing libraries without explicit user approval:
- **Runtime / Package Manager:** Node.js ≥ 22, `npm`
- **Framework:** Next.js (App Router), TypeScript (`strict: true`)
- **UI & Motion:** Tailwind CSS, shadcn/ui, `Plus Jakarta Sans` (`next/font/google`), `lucide-react` (`strokeWidth={1.75}`), `framer-motion`, `next-themes`, `recharts`
- **State & Validation:** `@tanstack/react-query`, `zod`
- **Database & ORM:** Neon PostgreSQL (`@neondatabase/serverless` `Pool` + `drizzle-orm/neon-serverless`), Drizzle Kit
- **Auth:** Better Auth (`Google OAuth` + `@better-auth/passkey` Face ID + `ALLOWED_EMAILS` whitelist)
- **AI / Vision:** Official `@google/genai` wrapped behind `src/lib/ai/ai-service.ts` (`GEMINI_MODEL` env var)
- **Testing:** `vitest`

---

## 4. Non-Negotiable Technical & Design Invariants

### Database & Accounting
- **Neon Driver:** Always use `Pool` (`@neondatabase/serverless`) + `drizzle-orm/neon-serverless`. **Never** use `drizzle-orm/neon-http` because interactive `db.transaction()` is required.
- **Integer Rupiah Only:** Store all IDR amounts as `bigint(..., { mode: "number" })`. Never use floats or decimals in DB columns or balance math.
- **Atomic Wallet Balances:** Every balance-affecting operation (`expense`, `income`, `transfer`, `split_bill`, `receivable_settlement`, edit, delete) MUST execute inside `db.transaction()`.
- **Accounting Integrity:**
  - `cash_amount` mutates wallet balance; `personal_amount` drives expense analytics & monthly budgets.
  - On split bills, `cash_amount = total_amount` and `personal_amount = owner_share_amount`.
  - `transfer` and `receivable_settlement` MUST NEVER count as Income.
  - Block deleting a split bill (`409 CONFLICT`) if any `receivable_payments` exist.
- **Multi-User Ready:** Every domain table includes `user_id`; every authenticated query MUST scope by `session.user.id`.
- **Recurring Idempotency:** Use `Asia/Jakarta` calendar math, end-of-month clamping (`min(dayOfMonth, daysInMonth)`), and unique `recurring_run_key` (`ON CONFLICT DO NOTHING`).

### AI, Split Bill & Security
- **Deterministic Split Bill Math:** LLM extracts receipt data only. All split calculations (many-to-many item sharing, even split, proportional tax/service/discount, Largest-Remainder rounding guaranteeing `sum(shares) === total_amount`) MUST live in `src/lib/domain/split-bill-engine.ts` with Vitest unit tests.
- **Zero Receipt Storage:** Compress receipt images client-side (`~300 KB` JPEG), forward inline to Gemini Vision on the server, and discard immediately. Never persist receipt images.
- **No Client-Side Secrets:** Never expose `GEMINI_API_KEY`, `DATABASE_URL`, `CRON_SECRET`, or plaintext API tokens to the browser.
- **Public Debt Link Isolation (`/owe/[token]` & `/api/public/owe/[token]`):**
  - Return `404` when token is invalid or `shareEnabled === false`.
  - Include `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.
  - Return only the strict sanitized DTO for that contact + owner's explicit `payment_profiles`. Never leak wallet balances, private transactions, or other contacts.

### UI/UX & iOS PWA
- **Floating Liquid Glass Bottom Navbar:** Single detached floating glass capsule (`h-[62px] rounded-full glass-nav`), `bottom-[calc(12px+env(safe-area-inset-bottom))]`, 5 icon-only slots (NO text labels, mandatory `aria-label`), Framer Motion `layoutId="navLens"`, center elevated Ocean Blue `.glass-fab` `+` orb (`54×54px`, `-translate-y-3.5`).
- **Scroll Clearance:** Every authenticated screen MUST preserve `pb-[calc(116px+env(safe-area-inset-bottom))]`.
- **Numbers & Privacy:** Apply `tabular-nums` to every numeric value and honor `Hide Balance` (`Rp ••••••`) across all screens and charts.

---

## 5. Command & Git Safety Boundaries

- **Allowed automatically:**
  - `npm run typecheck`
  - `npm run lint`
  - `npm run test`
  - `npm run build`
  - `npm run db:push` *(ONLY against Neon `dev` branch)*
- **Strictly FORBIDDEN without explicit user permission:**
  - `git commit`, `git push`, branch deletion, or force operations
  - `npm run db:migrate` against production (`main` branch)
  - Destructive database resets or drops

---

## 6. Definition of Done (Per Phase)

Before concluding any phase:
1. Verify all phase deliverables in `docs/PHASES.md` are complete and no future-phase scope leaked in.
2. Run `npm run typecheck`, `npm run lint`, `npm run test` (when tests exist), and `npm run build` — all must exit `0`.
3. Summarize what was built, list manual verification steps from `docs/PHASES.md`, and provide the suggested `git commit` command for the user to run.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
