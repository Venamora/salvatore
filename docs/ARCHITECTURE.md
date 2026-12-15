# Technical Architecture Specification (ARCHITECTURE.md)
## Salvatore — Full-Stack Serverless Monolith Blueprint

> **Status:** Draft v1.0  
> **Related Docs:** `docs/PRD.md` (Product & Features) · `docs/DESIGN.md` (UI/UX & Visual Tokens)  
> **Purpose:** Single source of truth untuk struktur kode, skema database Drizzle, kontrak API Zod, logika domain deterministik, integrasi AI, keamanan, dan standar testing.

---

## 1. Architecture Decision Records (Locked Decisions)

| Area | Decision | Rationale |
| :--- | :--- | :--- |
| **Package Manager & Runtime** | `npm` (Node.js ≥ 22) | Terinstall lokal (`v23.7` / `npm 11`), zero setup overhead |
| **App Framework** | **Next.js (App Router) + TypeScript (`strict: true`)** | 1 repo, 1 bahasa, FE PWA + Serverless API menyatu di Vercel |
| **FE ↔ BE Pattern** | **REST Route Handlers (`/api/*`) + TanStack Query** | Kontrak seragam untuk PWA, iOS Shortcuts, Cron, dan public link; mudah di-debug |
| **Database & Driver** | **Neon PostgreSQL** + `@neondatabase/serverless` (`Pool`) | Relational ACID, serverless pooling, auto-wake tanpa manual pause 7 hari; `Pool` wajib untuk interactive `db.transaction()` |
| **ORM & DB Workflow** | **Drizzle ORM** + Neon Dev Branch (`db:push` dev, `db:migrate` prod) | Bundle tipis untuk serverless cold start, identik dengan prod tanpa Docker lokal |
| **Wallet Balance Strategy** | Cached `wallets.balance` (`BIGINT`) updated atomically in `db.transaction()` | Baca dashboard instan, konsisten via ACID + helper rekonsiliasi audit |
| **Authentication** | **Better Auth** (`Google OAuth` + `Passkey / Face ID` + `ALLOWED_EMAILS`) | Praktis di iPhone tanpa password, aman terkunci ke whitelist email |
| **AI & Vision SDK** | Official **`@google/genai`** wrapped in `src/lib/ai/ai-service.ts` | Kontrol penuh Gemini Structured JSON Output & Vision inline base64; mudah ganti model lewat env |
| **Receipt Storage** | **None (Zero Persistence)** | Gambar struk dikompres di browser, diproses di memori server, lalu langsung dibuang |
| **Recurring Scheduler** | **Hybrid:** Vercel Daily Cron (`00:05 WIB`) + Lazy Catch-up on app open | Tahan kendala cron free tier, dijamin idempotent via unique `recurring_run_key` |
| **Testing & Quality** | **Vitest** (Unit Tests untuk logika kritis) + `tsc --noEmit` + ESLint | Menjamin matematika uang, pembulatan split bill, dan tanggal recurring 100% akurat |

---

## 2. Project Directory Structure

```text
salvatore/
├── docs/
│   ├── PRD.md
│   ├── DESIGN.md
│   ├── ARCHITECTURE.md
│   ├── PHASES.md
│   └── assets/
│       └── navbar-reference.jpg
├── public/
│   ├── manifest.webmanifest
│   ├── sw.js                         # Minimal PWA service worker (app shell / installability)
│   └── icons/                        # 180x180 apple-touch-icon, 192x192, 512x512
├── drizzle/                          # Generated SQL migrations (production)
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Plus Jakarta Sans, ThemeProvider, QueryProvider, MotionConfig
│   │   ├── globals.css               # Design tokens & Liquid Glass utilities
│   │   ├── robots.ts                 # Disallow /owe/ and /api/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx        # Google OAuth + Passkey Sign-In
│   │   ├── (app)/                    # Authenticated PWA shell (includes Floating Glass Navbar)
│   │   │   ├── layout.tsx            # Session check + Navbar + QuickAddSheet provider
│   │   │   ├── page.tsx              # Home Dashboard
│   │   │   ├── activity/page.tsx     # Activity & Analytics
│   │   │   ├── receivables/page.tsx  # Receivables & Contacts
│   │   │   └── plan/page.tsx         # Budgets, Recurring & Settings
│   │   ├── owe/
│   │   │   └── [token]/page.tsx      # Public Read-Only Debt Page (no navbar, noindex)
│   │   └── api/
│   │       ├── auth/[...all]/route.ts
│   │       ├── dashboard/route.ts
│   │       ├── wallets/route.ts
│   │       ├── wallets/[id]/route.ts
│   │       ├── categories/route.ts
│   │       ├── transactions/route.ts
│   │       ├── transactions/[id]/route.ts
│   │       ├── ai/parse-text/route.ts
│   │       ├── ai/scan-receipt/route.ts
│   │       ├── split-bills/route.ts
│   │       ├── split-bills/[id]/route.ts
│   │       ├── contacts/route.ts
│   │       ├── contacts/[id]/share-token/route.ts
│   │       ├── receivables/route.ts
│   │       ├── receivables/[id]/settle/route.ts
│   │       ├── payment-profiles/route.ts
│   │       ├── payment-profiles/[id]/route.ts
│   │       ├── budgets/route.ts
│   │       ├── recurring/route.ts
│   │       ├── recurring/[id]/route.ts
│   │       ├── api-tokens/route.ts
│   │       ├── api-tokens/[id]/route.ts
│   │       ├── public/owe/[token]/route.ts
│   │       ├── shortcuts/quick-add/route.ts
│   │       └── cron/recurring/route.ts
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives
│   │   ├── layout/                   # FloatingGlassNav, AppHeader, PrivacyToggle
│   │   ├── dashboard/                # HeroBalanceCard, WalletCarousel, CashflowCards
│   │   ├── quick-add/                # QuickActionSheet, AiPreviewCard, ManualTxForm
│   │   ├── split-bill/               # ReceiptScanner, SplitBillWizard (Steps 1–4), WaCopyCard
│   │   ├── receivables/              # ContactRow, SettlePaymentSheet, PublicDebtView
│   │   └── plan/                     # BudgetProgressCard, RecurringList, ShortcutsSetup
│   ├── hooks/                        # TanStack Query hooks + usePrivacyMode + useQuickAddSheet
│   └── lib/
│       ├── db/
│       │   ├── index.ts              # Neon Pool + Drizzle client
│       │   ├── schema.ts             # All Drizzle table definitions & relations
│       │   └── seed.ts               # Default categories & initial setup helper
│       ├── auth/
│       │   ├── auth.ts               # Better Auth server instance + Email Whitelist + Passkey
│       │   ├── auth-client.ts        # Better Auth React client
│       │   └── guards.ts             # requireSession, requireApiToken, requireCronSecret
│       ├── ai/
│       │   ├── ai-service.ts         # AIService interface + factory
│       │   ├── gemini-provider.ts    # @google/genai implementation (text + vision)
│       │   └── prompts.ts            # System prompts & JSON response schemas
│       ├── domain/
│       │   ├── split-bill-engine.ts  # Deterministic split math + largest-remainder rounding
│       │   ├── wallet-accounting.ts  # Atomic balance delta helpers + reconcileWalletBalance
│       │   ├── recurring-engine.ts   # Date clamping, next_run_date & idempotent materializer
│       │   ├── wa-formatter.ts       # WhatsApp bill text generator
│       │   └── __tests__/            # Vitest unit tests
│       ├── validation/               # Shared Zod schemas (FE forms + API payloads + AI outputs)
│       ├── api/
│       │   ├── client.ts             # Typed fetch wrapper for TanStack Query
│       │   ├── response.ts           # Standardized JSON success/error helpers
│       │   └── query-keys.ts         # Centralized TanStack Query key factory
│       ├── format.ts                 # IDR currency formatter, Asia/Jakarta date helpers
│       └── motion.ts                 # Framer Motion spring presets
├── drizzle.config.ts
├── next.config.ts
├── vitest.config.ts
├── vercel.json
├── .env.example
└── AGENTS.md
```

---

## 3. Database Architecture (Neon PostgreSQL + Drizzle ORM)

### 3.1 Driver & Connection Pattern (CRITICAL)
> **Aturan Wajib:** Gunakan **`Pool` dari `@neondatabase/serverless` + `drizzle-orm/neon-serverless`** — **BUKAN** `drizzle-orm/neon-http`.
> - Alasan: Driver HTTP Neon tidak mendukung *interactive multi-step SQL transactions* (`await db.transaction(async (tx) => { ... })`), sedangkan operasi **Split Bill**, **Transfer**, **Settlement**, dan **Edit/Delete Transaksi** wajib atomik dalam satu transaksi ACID.

```ts
// src/lib/db/index.ts
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
export type DbClient = typeof db;
```

### 3.2 Dev & Production Migration Workflow
- **Local Development:** Gunakan **Neon Dev Branch** (`DATABASE_URL` di `.env.local` menunjuk ke branch `dev`, bukan `main`). Jalankan `npm run db:push` (`drizzle-kit push`) untuk iterasi cepat.
- **Production Deployment:** Generate SQL migration via `npm run db:generate` (`drizzle-kit generate`), commit folder `drizzle/`, lalu apply ke branch `main` via `npm run db:migrate` (`drizzle-kit migrate`).

### 3.3 Exact Table & Column Schema (`src/lib/db/schema.ts`)

Konvensi global:
- Semua nominal mata uang IDR memakai **`bigint("...", { mode: "number" })`** (integer Rupiah utuh; `Number.MAX_SAFE_INTEGER` ≈ Rp9 kuadriliun — nol *floating-point drift*).
- Semua tabel domain memiliki **`user_id`** (`text`, FK ke `users.id`, `onDelete: "cascade"`) agar siap multi-user di masa depan.
- Semua timestamp menggunakan **`timestamp("...", { withTimezone: true })`** disimpan dalam UTC dan diformat ke `Asia/Jakarta` di presentation/domain layer.

#### Auth Tables (Managed by Better Auth Drizzle Adapter)
- `users`: `id (text PK)`, `name (text)`, `email (text unique)`, `email_verified (boolean)`, `image (text?)`, `default_wallet_id (uuid?)`, `created_at`, `updated_at`
- `sessions`, `accounts`, `verifications`, `passkeys` *(standard Better Auth + `@better-auth/passkey` schema)*

#### Core Financial Tables

1. **`wallets`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `name`: `text("name").notNull()` *(e.g., "BCA", "GoPay")*
   - `type`: `walletTypeEnum("type").notNull()` — `'bank' | 'ewallet' | 'cash' | 'credit'`
   - `initialBalance`: `bigint("initial_balance", { mode: "number" }).notNull().default(0)`
   - `balance`: `bigint("balance", { mode: "number" }).notNull().default(0)` *(cached, atomically updated)*
   - `colorPreset`: `text("color_preset").notNull().default("ocean-blue")`
   - `icon`: `text("icon").notNull().default("wallet")`
   - `isArchived`: `boolean("is_archived").notNull().default(false)`
   - `createdAt`, `updatedAt`
   - **Indexes:** `(user_id, is_archived)`

2. **`categories`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `name`: `text("name").notNull()`
   - `type`: `categoryTypeEnum("type").notNull()` — `'expense' | 'income'`
   - `icon`: `text("icon").notNull()` *(Lucide icon name)*
   - `color`: `text("color").notNull()`
   - `isDefault`: `boolean("is_default").notNull().default(false)`
   - `createdAt`
   - **Unique:** `(user_id, name, type)`

3. **`transactions`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `walletId`: `uuid("wallet_id").notNull().references(() => wallets.id, { onDelete: "restrict" })`
   - `toWalletId`: `uuid("to_wallet_id").references(() => wallets.id, { onDelete: "restrict" })` *(only when `type = 'transfer'`)*
   - `categoryId`: `uuid("category_id").references(() => categories.id, { onDelete: "set null" })`
   - `type`: `transactionTypeEnum("type").notNull()` — `'expense' | 'income' | 'transfer' | 'receivable_settlement'`
   - `cashAmount`: `bigint("cash_amount", { mode: "number" }).notNull()` *(exact wallet delta magnitude; for transfer, amount deducted from source incl. fee)*
   - `transferFee`: `bigint("transfer_fee", { mode: "number" }).notNull().default(0)` *(destination receives `cashAmount - transferFee`)*
   - `personalAmount`: `bigint("personal_amount", { mode: "number" }).notNull()` *(used for expense analytics & budgets; equals owner's share on split bills, `0` on transfers & settlements)*
   - `merchant`: `text("merchant").notNull()`
   - `note`: `text("note")`
   - `rawInput`: `text("raw_input")` *(original AI text if created via LLM/Shortcuts)*
   - `occurredAt`: `timestamp("occurred_at", { withTimezone: true }).notNull()`
   - `recurringRuleId`: `uuid("recurring_rule_id").references(() => recurringRules.id, { onDelete: "set null" })`
   - `recurringRunKey`: `text("recurring_run_key").unique()` *(format `${ruleId}:${YYYY-MM-DD}` for DB-level idempotency)*
   - `createdAt`, `updatedAt`
   - **Indexes:** `(user_id, occurred_at DESC)`, `(user_id, type, occurred_at)`, `(wallet_id)`

4. **`contacts`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `name`: `text("name").notNull()`
   - `phone`: `text("phone")`
   - `shareToken`: `text("share_token").notNull().unique()` *(21+ char cryptographic URL-safe `nanoid`)*
   - `shareEnabled`: `boolean("share_enabled").notNull().default(true)`
   - `createdAt`, `updatedAt`
   - **Unique:** `(user_id, name)`

5. **`payment_profiles`** *(Explicitly configured bank/e-wallet info shown on `/owe/[token]` & WA copy)*
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `label`: `text("label").notNull()` *(e.g., "Primary BCA")*
   - `bankName`: `text("bank_name").notNull()`
   - `accountNumber`: `text("account_number").notNull()`
   - `accountHolder`: `text("account_holder").notNull()`
   - `isDefault`: `boolean("is_default").notNull().default(false)`
   - `createdAt`

6. **`split_bills`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `transactionId`: `uuid("transaction_id").notNull().unique().references(() => transactions.id, { onDelete: "cascade" })`
   - `merchant`: `text("merchant").notNull()`
   - `splitMode`: `splitModeEnum("split_mode").notNull()` — `'itemized' | 'even'`
   - `subtotal`: `bigint("subtotal", { mode: "number" }).notNull()`
   - `taxAmount`: `bigint("tax_amount", { mode: "number" }).notNull().default(0)`
   - `serviceAmount`: `bigint("service_amount", { mode: "number" }).notNull().default(0)`
   - `discountAmount`: `bigint("discount_amount", { mode: "number" }).notNull().default(0)`
   - `totalAmount`: `bigint("total_amount", { mode: "number" }).notNull()`
   - `ownerShareAmount`: `bigint("owner_share_amount", { mode: "number" }).notNull()`
   - `billedAt`: `timestamp("billed_at", { withTimezone: true }).notNull()`
   - `createdAt`

7. **`split_bill_items`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `splitBillId`: `uuid("split_bill_id").notNull().references(() => splitBills.id, { onDelete: "cascade" })`
   - `name`: `text("name").notNull()`
   - `quantity`: `integer("quantity").notNull().default(1)`
   - `unitPrice`: `bigint("unit_price", { mode: "number" }).notNull()`
   - `subtotal`: `bigint("subtotal", { mode: "number" }).notNull()`
   - `sortOrder`: `integer("sort_order").notNull().default(0)`

8. **`split_bill_item_assignments`** *(Many-to-Many: 1 item ↔ many people, 1 person ↔ many items)*
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `itemId`: `uuid("item_id").notNull().references(() => splitBillItems.id, { onDelete: "cascade" })`
   - `assigneeType`: `assigneeTypeEnum("assignee_type").notNull()` — `'owner' | 'contact'`
   - `contactId`: `uuid("contact_id").references(() => contacts.id, { onDelete: "restrict" })` *(null iff `assigneeType = 'owner'`)*
   - **Check / App Guard:** `(assignee_type = 'owner' AND contact_id IS NULL) OR (assignee_type = 'contact' AND contact_id IS NOT NULL)`
   - **Unique:** Partial unique index on `(item_id, assignee_type)` where `assignee_type = 'owner'`, and `(item_id, contact_id)` where `contact_id IS NOT NULL`.

9. **`receivables`**
   - `id`: `uuid().defaultRandom().primaryKey()`
   - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
   - `splitBillId`: `uuid("split_bill_id").references(() => splitBills.id, { onDelete: "cascade" })`
   - `contactId`: `uuid("contact_id").notNull().references(() => contacts.id, { onDelete: "restrict" })`
   - `title`: `text("title").notNull()`
   - `amountOwed`: `bigint("amount_owed", { mode: "number" }).notNull()`
   - `amountPaid`: `bigint("amount_paid", { mode: "number" }).notNull().default(0)`
   - `status`: `receivableStatusEnum("status").notNull().default("unpaid")` — `'unpaid' | 'partial' | 'paid'`
   - `occurredAt`: `timestamp("occurred_at", { withTimezone: true }).notNull()`
   - `createdAt`, `updatedAt`
   - **Indexes:** `(user_id, contact_id, status)`

10. **`receivable_payments`**
    - `id`: `uuid().defaultRandom().primaryKey()`
    - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
    - `receivableId`: `uuid("receivable_id").notNull().references(() => receivables.id, { onDelete: "restrict" })`
    - `transactionId`: `uuid("transaction_id").notNull().unique().references(() => transactions.id, { onDelete: "cascade" })`
    - `walletId`: `uuid("wallet_id").notNull().references(() => wallets.id, { onDelete: "restrict" })`
    - `amount`: `bigint("amount", { mode: "number" }).notNull()`
    - `paidAt`: `timestamp("paid_at", { withTimezone: true }).notNull()`
    - `note`: `text("note")`

11. **`budgets`**
    - `id`: `uuid().defaultRandom().primaryKey()`
    - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
    - `categoryId`: `uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" })`
    - `month`: `char("month", { length: 7 }).notNull()` *(format `'YYYY-MM'`)*
    - `limitAmount`: `bigint("limit_amount", { mode: "number" }).notNull()`
    - `createdAt`, `updatedAt`
    - **Unique:** `(user_id, category_id, month)`

12. **`recurring_rules`**
    - `id`: `uuid().defaultRandom().primaryKey()`
    - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
    - `walletId`: `uuid("wallet_id").notNull().references(() => wallets.id, { onDelete: "restrict" })`
    - `categoryId`: `uuid("category_id").references(() => categories.id, { onDelete: "set null" })`
    - `type`: `recurringTypeEnum("type").notNull()` — `'expense' | 'income'`
    - `amount`: `bigint("amount", { mode: "number" }).notNull()`
    - `merchant`: `text("merchant").notNull()`
    - `note`: `text("note")`
    - `frequency`: `frequencyEnum("frequency").notNull()` — `'daily' | 'weekly' | 'monthly' | 'yearly'`
    - `dayOfMonth`: `integer("day_of_month")` *(1–31 for monthly/yearly)*
    - `nextRunDate`: `date("next_run_date").notNull()` *(`YYYY-MM-DD` in `Asia/Jakarta`)*
    - `isActive`: `boolean("is_active").notNull().default(true)`
    - `createdAt`, `updatedAt`
    - **Indexes:** `(is_active, next_run_date)`

13. **`api_tokens`** *(For iOS Shortcuts)*
    - `id`: `uuid().defaultRandom().primaryKey()`
    - `userId`: `text("user_id").notNull().references(() => users.id, { onDelete: "cascade" })`
    - `name`: `text("name").notNull()`
    - `tokenHash`: `text("token_hash").notNull().unique()` *(SHA-256 hex; plaintext shown once on creation)*
    - `lastUsedAt`: `timestamp("last_used_at", { withTimezone: true })`
    - `revokedAt`: `timestamp("revoked_at", { withTimezone: true })`
    - `createdAt`

---

## 4. Core Domain Logic Contracts (`src/lib/domain/`)

### 4.1 Wallet Accounting & Balance Delta Matrix (`wallet-accounting.ts`)

Semua mutasi saldo **wajib** dieksekusi di dalam `await db.transaction(async (tx) => { ... })` menggunakan SQL atomic increment (`balance = balance + delta`):

| Transaction Type | Source Wallet (`walletId`) Delta | Destination Wallet (`toWalletId`) Delta | `personalAmount` (Analytics & Budgets) |
| :--- | :---: | :---: | :---: |
| `expense` (normal) | `-cashAmount` | — | `cashAmount` |
| `expense` (split bill) | `-totalAmount` | — | `ownerShareAmount` |
| `income` | `+cashAmount` | — | `0` *(counted in Income analytics via `cashAmount`)* |
| `transfer` | `-cashAmount` | `+(cashAmount - transferFee)` | `transferFee` *(0 if no fee)* |
| `receivable_settlement` | `+cashAmount` | — | `0` *(NOT counted as Income)* |

- **Edit Transaction:** Hitung selisih reversal dari state lama (`-oldDelta`) lalu terapkan state baru (`+newDelta`) dalam 1 `db.transaction`. Jika `walletId` berubah, revert dompet lama dan apply ke dompet baru.
- **Delete Transaction:** Revert delta saldo dompet secara atomik. Jika transaksi terhubung ke `split_bills` yang sudah memiliki `receivable_payments`, API wajib menolak (`409 CONFLICT`) hingga payment dibatalkan lebih dulu.
- **Reconciliation Helper (`reconcileWalletBalance(tx, walletId)`):** Fungsi utilitas untuk menghitung ulang `initialBalance + SUM(all deltas)` dan mengoreksi `wallets.balance` jika sewaktu-waktu diperlukan untuk audit.

### 4.2 Deterministic Split Bill Engine (`split-bill-engine.ts`)

LLM **dilarang** menghitung total pembagian. Semua kalkulasi berjalan di pure TypeScript function berikut (dan memiliki 100% unit test coverage di Vitest):

```ts
export type ParticipantKey = "owner" | `contact:${string}`;

export interface SplitBillEngineInput {
  mode: "itemized" | "even";
  participants: ParticipantKey[]; // must include at least 1 participant
  items: Array<{
    id: string;
    name: string;
    subtotal: number; // integer IDR >= 0
    assignees: ParticipantKey[]; // non-empty in itemized mode
  }>;
  taxAmount: number;      // integer IDR >= 0
  serviceAmount: number;  // integer IDR >= 0
  discountAmount: number; // integer IDR >= 0
  expectedTotal?: number; // receipt total read by AI for checksum diff
}

export interface ParticipantBreakdown {
  participant: ParticipantKey;
  itemsSubtotal: number;   // unrounded exact share rounded via largest remainder
  taxShare: number;
  serviceShare: number;
  discountShare: number;
  finalAmount: number;     // exact integer IDR
  assignedItems: Array<{
    itemId: string;
    itemName: string;
    sharedByCount: number;
    shareAmount: number;
  }>;
}

export interface SplitBillEngineOutput {
  calculatedSubtotal: number;
  calculatedTotal: number;
  checksumDiff: number; // 0 when expectedTotal matches calculatedTotal
  ownerShareAmount: number;
  breakdowns: ParticipantBreakdown[];
}
```

**Invarian Matematis Wajib:**
1. $\text{calculatedTotal} = \sum \text{items.subtotal} + \text{taxAmount} + \text{serviceAmount} - \text{discountAmount}$.
2. Untuk mode `itemized`: setiap item dibagi rata $\frac{\text{subtotal}}{k}$ ke $k$ `assignees`; lalu `taxAmount`, `serviceAmount`, dan `discountAmount` didistribusikan secara proporsional berdasarkan rasio $\frac{S_i}{S_{\text{total}}}$.
3. Untuk mode `even`: `calculatedTotal` dibagi rata ke `participants.length`.
4. **Largest-Remainder Rounding:** Floor semua nilai raw, lalu distribusikan sisa `calculatedTotal - sum(floored)` sebesar `+1` Rupiah ke partisipan dengan bagian desimal terbesar (tie-breaker deterministik: `owner` terlebih dahulu, lalu urutan alfabetis `ParticipantKey`).
5. **Hard Assertion:** `sum(breakdowns.map(b => b.finalAmount)) === calculatedTotal`.

### 4.3 Recurring Transactions Engine (`recurring-engine.ts`)
- **Timezone:** Semua perhitungan tanggal kalender memakai `Asia/Jakarta` (UTC+7).
- **End-of-Month Clamping:** Untuk `frequency = 'monthly'` dengan `dayOfMonth = 31`, pada bulan Februari (28/29 hari) atau April (30 hari), tanggal di-clamp ke `Math.min(dayOfMonth, daysInMonth)` tanpa kehilangan nilai asli `dayOfMonth = 31` untuk bulan berikutnya.
- **Idempotency:** Saat menjalankan rule untuk tanggal `YYYY-MM-DD`, insert ke `transactions` menyertakan `recurringRunKey = "${rule.id}:${dateStr}"` dengan `ON CONFLICT (recurring_run_key) DO NOTHING`.
- **Hybrid Trigger:**
  1. `GET /api/cron/recurring` (Vercel Daily Cron `5 17 * * *` UTC = `00:05 WIB`) memproses seluruh user yang memiliki rule jatuh tempo (`is_active = true AND next_run_date <= todayWib`).
  2. `GET /api/dashboard` memanggil `materializeDueRecurringForUser(userId)` secara non-blocking / cepat hanya jika query ringan mendeteksi ada `next_run_date <= todayWib`.

---

## 5. Authentication, Authorization & Security

### 5.1 Better Auth Configuration (`src/lib/auth/auth.ts`)
- Adapter: `drizzleAdapter(db, { provider: "pg" })`
- Providers: `socialProviders.google` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- Plugins: `passkey({ rpID, rpName: "Salvatore", origin })` (memungkinkan Face ID / Touch ID di Safari iPhone setelah login Google pertama)
- **Email Whitelist Guard:**
  - Environment variable `ALLOWED_EMAILS` (comma-separated lowercase emails).
  - Diterapkan di Better Auth `databaseHooks.user.create.before` **dan** `databaseHooks.session.create.before` — jika email tidak ada di whitelist, lempar error `FORBIDDEN` sehingga user asing tidak pernah bisa membuat akun atau sesi.

### 5.2 Route Protection Guards (`src/lib/auth/guards.ts`)
1. `requireSession(request)`: Validasi session cookie Better Auth; return `{ user }` atau `401 UNAUTHORIZED`. Semua query DB wajib memfilter `eq(table.userId, user.id)`.
2. `requireApiToken(request)`: Ambil `Authorization: Bearer <token>`, hitung `SHA-256(token)`, cocokkan di tabel `api_tokens` (`revoked_at IS NULL`), update `last_used_at`, return `{ user }`.
3. `requireCronSecret(request)`: Cocokkan `Authorization: Bearer ${process.env.CRON_SECRET}` secara timing-safe.
4. **Public Share Route (`/api/public/owe/[token]` & `/owe/[token]`):**
   - Tidak butuh session, hanya lookup `contacts.shareToken = token AND contacts.shareEnabled = true`.
   - Mengembalikan `404 NOT_FOUND` (bukan `403`, untuk mencegah token enumeration) jika token tidak valid atau dimatikan.
   - Wajib menyertakan header `X-Robots-Tag: noindex, nofollow` dan `Cache-Control: no-store`.
   - **DTO Allow-List ketat:** Hanya `ownerDisplayName`, `contactName`, `paymentProfiles[]` (bank, no rek, atas nama), `summary` (`totalRemaining`, `openBillCount`), dan `bills[]` (hanya bill & item milik kontak tersebut).

---

## 6. API Contracts (REST + Zod)

### 6.1 Standard Response Envelope
- **Success:** `{ "data": T }` (HTTP `200` / `201`)
- **Error:** `{ "error": { "code": "VALIDATION_ERROR" | "UNAUTHORIZED" | "NOT_FOUND" | "CONFLICT" | "AI_UNAVAILABLE" | "RATE_LIMITED", "message": string, "details"?: unknown } }`

### 6.2 Core Endpoint Contracts

| Endpoint | Request Payload (Zod) | Response `data` Shape |
| :--- | :--- | :--- |
| `GET /api/dashboard?month=YYYY-MM` | Query `month` (default current WIB month) | `{ netWorth, wallets[], cashflow: { income, personalSpend }, receivablesSummary: { totalOwed, contactCount }, recentTransactions[] }` |
| `POST /api/wallets` | `{ name, type, initialBalance, colorPreset, icon }` | Created `Wallet` |
| `POST /api/transactions` | `{ type, walletId, toWalletId?, categoryId?, cashAmount, transferFee?, merchant, note?, occurredAt, rawInput? }` | Created `Transaction` + updated wallet balance(s) |
| `POST /api/ai/parse-text` | `{ text: string (1..500) }` | `{ draft: { type, amount, merchant, categoryId, walletId, occurredAt, note }, confidence: "high"\|"medium"\|"low" }` |
| `POST /api/ai/scan-receipt` | `{ imageBase64: string, mimeType: "image/jpeg"\|"image/png"\|"image/webp" }` *(max 1.5 MB post-compression)* | `{ merchant, billedAt, items: [{ name, quantity, unitPrice, subtotal }], subtotal, taxAmount, serviceAmount, discountAmount, totalAmount, checksumDiff }` |
| `POST /api/split-bills` | `{ walletId, categoryId, merchant, billedAt, mode, participants[], items[], taxAmount, serviceAmount, discountAmount }` | `{ transaction, splitBill, receivables[], shareLinks: [{ contactId, contactName, amountOwed, shareUrl, waText }] }` |
| `POST /api/receivables/[id]/settle` | `{ amount: number (>0, <= remaining), walletId, paidAt?, note? }` | `{ receivable, payment, transaction }` |
| `PATCH /api/contacts/[id]/share-token` | `{ action: "toggle", enabled: boolean } \| { action: "rotate" }` | `{ contactId, shareToken, shareEnabled, shareUrl }` |
| `GET /api/public/owe/[token]` | — | `{ ownerName, contactName, paymentProfiles[], totalRemaining, openBills[], recentSettled[] }` |
| `PUT /api/budgets` | `{ categoryId, month: "YYYY-MM", limitAmount (>0) }` | Upserted `Budget` with `spentAmount` & `percentage` |
| `POST /api/shortcuts/quick-add` | `{ text: string, autoSave?: boolean (default true) }` | `{ saved: boolean, summaryText: string, transaction?, draft? }` |

---

## 7. AI Layer Architecture (`src/lib/ai/`)

### 7.1 Provider Abstraction (`ai-service.ts`)
```ts
export interface AIService {
  parseTransactionText(input: {
    text: string;
    nowIsoWib: string;
    wallets: Array<{ id: string; name: string; type: string }>;
    defaultWalletId: string | null;
    categories: Array<{ id: string; name: string; type: "expense" | "income" }>;
  }): Promise<ParsedTransactionDraft>;

  scanReceiptImage(input: {
    imageBase64: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    nowIsoWib: string;
  }): Promise<ScannedReceiptDraft>;
}
```
- Implementasi default: `GeminiAIService` menggunakan `@google/genai` dengan model dari `process.env.GEMINI_MODEL` (mis. `gemini-2.5-flash` atau model Flash terbaru yang aktif di Google AI Studio).
- Seluruh output AI menggunakan `responseMimeType: "application/json"` + `responseSchema`, lalu **wajib di-parse ulang dengan Zod** sebelum dikembalikan ke client.

### 7.2 Prompt Contracts (`prompts.ts`)
1. **Text Parsing Prompt (`parseTransactionText`):**
   - Instruksi: Parse bahasa Indonesia, Inggris, dan campuran kasual (konversi singkatan seperti `rb`/`k` → `×1.000`, `jt`/`m` → `×1.000.000`, `gopay`/`bca`/`cash` → cocokkan ke `wallets[]`, waktu relatif seperti `"tadi jam 2"`/`"kemarin malam"` → hitung berdasarkan `nowIsoWib` zona `Asia/Jakarta`).
   - Jika dompet tidak disebut, gunakan `defaultWalletId`. Jika tidak yakin kategori/nominal, set `confidence: "low"`.
2. **Vision Receipt Scan Prompt (`scanReceiptImage`):**
   - Instruksi: Ekstrak seluruh line items dari struk kasir (Indonesia/Inggris) sebagai bilangan bulat Rupiah (hapus pemisah ribuan `.` atau `,`, abaikan `,00` sen). Pisahkan `taxAmount` (PB1/PPN), `serviceAmount` (Service Charge), dan `discountAmount` (nilai positif) dari `items[]`. Jangan hitung ulang pembagian teman.
   - **Lifecycle:** Client mengompres gambar (`browser-image-compression`, max `1600px`, target `~300 KB` JPEG) → dikirim ke `/api/ai/scan-receipt` → diteruskan inline ke Gemini → buffer langsung keluar dari scope (tidak ditulis ke disk/storage).
3. **Error Handling:** Tangkap HTTP `429` → return `{ code: "RATE_LIMITED" }`, timeout/5xx → `{ code: "AI_UNAVAILABLE" }`. UI otomatis menawarkan fallback ke tab **Manual** dengan mempertahankan teks input user.

---

## 8. Frontend Data & State Architecture

### 8.1 TanStack Query Key Factory (`src/lib/api/query-keys.ts`)
```ts
export const queryKeys = {
  dashboard: (month: string) => ["dashboard", month] as const,
  wallets: ["wallets"] as const,
  categories: ["categories"] as const,
  transactions: (filters: Record<string, unknown>) => ["transactions", filters] as const,
  receivables: ["receivables"] as const,
  contacts: ["contacts"] as const,
  budgets: (month: string) => ["budgets", month] as const,
  recurring: ["recurring"] as const,
  paymentProfiles: ["payment-profiles"] as const,
  apiTokens: ["api-tokens"] as const,
};
```

### 8.2 Cache Invalidation Rules
- **Create / Edit / Delete Transaction:** invalidate `dashboard`, `wallets`, `transactions`, `budgets`.
- **Create Split Bill:** invalidate `dashboard`, `wallets`, `transactions`, `budgets`, `receivables`, `contacts`.
- **Settle Receivable:** invalidate `dashboard`, `wallets`, `transactions`, `receivables`.
- **Wallet / Budget / Recurring Mutation:** invalidate key terkait + `dashboard`.

### 8.3 Client-Only State
- **Privacy Mode (`Hide Balance`):** Context/hook ringan (`usePrivacyMode`) disimpan di `localStorage` key `salvatore:hide-balance`.
- **Theme:** `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`).
- **Quick Add Sheet:** Global React Context di `(app)/layout.tsx` agar tombol `+` di Floating Glass Navbar bisa membuka sheet dari halaman mana saja.

---

## 9. Environment Variables & Deployment Config

### 9.1 `.env.example`
```bash
# Database (Neon PostgreSQL — use Dev Branch locally, Main Branch in Vercel Prod)
DATABASE_URL="postgresql://user:pass@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# Better Auth
BETTER_AUTH_SECRET="generate-32-byte-random-base64-string"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Google OAuth (Google Cloud Console)
GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-xxxx"

# Access Control (Comma-separated lowercase emails)
ALLOWED_EMAILS="your.email@gmail.com"

# Google Gemini AI (Google AI Studio)
GEMINI_API_KEY="AIzaSy..."
GEMINI_MODEL="gemini-2.5-flash"

# Vercel Cron Secret
CRON_SECRET="generate-32-byte-random-hex-string"
```

### 9.2 `vercel.json`
```json
{
  "crons": [
    {
      "path": "/api/cron/recurring",
      "schedule": "5 17 * * *"
    }
  ]
}
```
*(17:05 UTC = 00:05 WIB setiap hari.)*

---

## 10. Testing & Quality Guardrails

### 10.1 Required `package.json` Scripts
```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "db:push": "drizzle-kit push",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio"
  }
}
```

### 10.2 Mandatory Unit Test Suites (Vitest)
1. **`split-bill-engine.test.ts`:**
   - Single-item & multi-item per person, **1 item shared by 2, 3, and 7 people** (non-divisible Rupiah).
   - Proportional tax (PB1 10%), service charge (5%), and discount combined.
   - Largest-Remainder rounding invariant (`sum === totalAmount` across edge cases).
   - Quick Even Split mode & checksum mismatch detection.
2. **`wallet-accounting.test.ts`:**
   - Balance delta calculation for `expense`, `income`, `transfer` (with & without `transferFee`), `split_bill` (`cashAmount` vs `personalAmount`), and `receivable_settlement`.
   - Edit & delete reversal deltas (including changing wallet on edit).
3. **`recurring-engine.test.ts`:**
   - End-of-month clamping (`dayOfMonth = 31` across Jan → Feb [leap & non-leap] → Mar → Apr).
   - Idempotent `recurringRunKey` generation & multi-day catch-up calculation.
