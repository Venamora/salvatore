# Product Requirements Document (PRD)
## Salvatore — Personal Money Tracker & Smart Split-Bill PWA

> [!NOTE]
> **Status:** Draft v1.0 (Ready for Review)  
> **Target Platform:** iOS PWA (Safari *Add to Home Screen*) & Responsive Desktop Web  
> **App UI Language:** English *(AI parser supports Indonesian, English, and mixed inputs)*  
> **Target Infrastructure Cost:** Rp0 / month *(Vercel Hobby + Neon Free + Gemini Flash Free Tier)*

---

## 1. Product Overview

**Salvatore** *(working name, can be renamed anytime)* adalah aplikasi *personal money tracking* berbasis **Progressive Web App (PWA)** yang dirancang khusus agar terasa seperti aplikasi iOS native tanpa perlu publikasi ke App Store.

Fokus utamanya adalah menghilangkan hambatan utama pencatatan keuangan pribadi (**malas input manual** dan **ribetnya split bill + nagih piutang**) melalui:
1. **AI Natural Language Quick Add** — ketik santai (mis. `"28 rb kopi kenangan tadi jam 2"` atau `"grab 35k gopay"`), langsung jadi draft transaksi terstruktur dalam 1 tap konfirmasi.
2. **Vision Receipt Scan → Split Bill → Auto Receivables** — foto struk, AI ekstrak item & pajak, assign item secara *many-to-many*, otomatis hitung pembagian proporsional, catat pengeluaran pribadi secara akurat, buat piutang teman, dan bagikan **public link** agar teman bisa langsung melihat rincian utangnya.
3. **iOS Shortcuts Integration** — input pengeluaran dari Lock Screen / Action Button / Back Tap tanpa membuka aplikasi.

### Target User & Tenancy
- **MVP:** 1 akun pribadi (akses dikunci menggunakan *email whitelist*).
- **Future-ready:** Seluruh tabel transaksional wajib memiliki `user_id` sehingga arsitektur siap untuk multi-user (mis. pasangan/teman) tanpa migrasi besar.

---

## 2. Scope Definition

### In-Scope (MVP)
- **PWA iOS-Native Experience:** Standalone fullscreen mode, custom app icon, dynamic Light/Dark mode, iOS safe-area handling (Dynamic Island & home indicator).
- **Privacy Mode ("Hide Balance"):** 1-tap toggle untuk menyamarkan seluruh nominal uang di layar (`Rp ••••••`).
- **Multi-Wallet & Transfers:** Kelola banyak dompet/rekening (Bank, E-Wallet, Cash, Credit Card) + transfer antar dompet tanpa merusak laporan pemasukan/pengeluaran.
- **LLM Natural Language Quick Add:** Parsing teks bebas (ID/EN/campuran) menjadi transaksi terstruktur + *1-tap Confirmation/Edit Preview Card*.
- **Vision Receipt Scan + Split Bill Engine:**
  - Foto struk dari kamera iPhone → kompres di client → ekstrak JSON via Vision LLM → **foto langsung dibuang** (tidak disimpan).
  - **Mode Assign per Item (Many-to-Many):** 1 orang bisa mengambil banyak item, dan **1 item bisa dibagi ke banyak orang** (sharing item).
  - **Mode Quick Even Split:** Bagi rata total struk ke $N$ orang.
  - Pembagian **Tax (PB1), Service Charge, dan Discount secara proporsional** dengan perhitungan deterministik di kode.
- **Auto Receivables (Piutang) & Settlement:**
  - Otomatis mencatat piutang per teman saat split bill disimpan.
  - Pelunasan penuh maupun bertahap/nyicil (*partial payment*) dengan pilihan masuk ke dompet tujuan.
- **WhatsApp Copy Message & Public Shareable Debt Link (`/owe/[token]`):**
  - Salin ringkasan tagihan rapi untuk WhatsApp lengkap dengan info rekening/e-wallet dan link publik.
  - Halaman publik **read-only tanpa login** tempat teman melihat rincian utang mereka ke pemilik akun beserta tombol copy nomor rekening.
- **Monthly Budgets per Category:** Target budget bulanan dengan progress bar & indikator peringatan (80% warning, ≥100% over budget).
- **Recurring Transactions:** Aturan transaksi berulang (gaji, kos, langganan) yang otomatis tercatat tepat waktu tanpa duplikasi.
- **iOS Shortcuts API Endpoint:** Endpoint aman dengan Personal API Token untuk quick add via teks LLM.

### Out-of-Scope (Post-MVP / Future)
- Export CSV / Excel *(sesuai keputusan ruang lingkup)*.
- Penyimpanan arsip file foto struk di Object Storage.
- Pencatatan Hutang (*Payables* / saat teman yang menalangi kita).
- Multi-currency otomatis & tracking portofolio investasi/saham.
- Native SwiftUI iOS app & Home Screen Widgets.

---

## 3. System Architecture & Tech Stack

### 3.1 Tech Stack Summary

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework (FE + BE)** | **Next.js (App Router) + TypeScript** | Full-stack monolith ringan: PWA frontend + Serverless API routes dalam 1 repo |
| **UI & Styling** | **Tailwind CSS + shadcn/ui** | Clean iOS Native Minimalist UI, Light/Dark mode, bottom sheets & drawer |
| **Client Data & Cache** | **TanStack Query (React Query)** | Optimistic UI, caching instan antar tab, background revalidation |
| **Charts & Image Tools** | **Recharts** + **Canvas API (`browser-image-compression`)** | Grafik cashflow/budget + kompresi foto struk di browser (4 MB → ~300 KB) |
| **Validation & Schema** | **Zod** | Single source of truth untuk validasi form, API payload, dan LLM JSON output |
| **Database** | **Neon PostgreSQL (Free Tier)** | Relational ACID DB, serverless pooling native, auto-wake tanpa manual pause 7 hari |
| **ORM** | **Drizzle ORM** | Lightweight, type-safe SQL builder, cepat untuk cold start serverless & ACID transactions |
| **Authentication** | **Better Auth** | Google OAuth + Passkey (iPhone Face ID) + Email Whitelist guard |
| **AI & Receipt OCR** | **Google Gemini Flash API** (`@google/genai`) | 1 provider multimodal (text parsing + receipt vision) dibungkus dalam `aiService` abstraction |
| **Hosting & Cron** | **Vercel (Hobby Plan)** | Zero-config deployment, HTTPS otomatis (wajib untuk PWA & kamera iPhone), daily cron |

### 3.2 High-Level Architecture Diagram

```mermaid
flowchart TD
    iPhone["iPhone PWA (Safari Standalone)"]
    Desktop["Desktop Browser"]
    Shortcuts["iOS Shortcuts (Action Button / Lock Screen)"]

    subgraph Vercel["Vercel Serverless (Next.js App Router)"]
        UI["React PWA UI + TanStack Query"]
        Auth["Better Auth (Google OAuth / Face ID + Email Whitelist)"]
        API["API Route Handlers (/api/*)"]
        PublicRoute["Public Debt Page (/owe/[token])"]
        SplitEngine["Deterministic Split Bill Engine (TS)"]
        AIService["aiService Abstraction Layer"]
        Cron["Daily Recurring Scheduler + Lazy Catch-up"]
    end

    Gemini["Google Gemini Flash API (Text + Vision Structured JSON)"]
    Neon[("Neon PostgreSQL (Drizzle ORM)")]

    iPhone --> UI
    Desktop --> UI
    iPhone -.->|"Public Share Link"| PublicRoute
    Shortcuts -->|"POST + Bearer Token"| API

    UI --> Auth
    UI --> API
    Auth --> Neon
    PublicRoute -->|"Sanitized Read-Only Query"| Neon
    API --> SplitEngine
    API --> AIService
    API -->|"ACID Transactions"| Neon
    Cron -->|"Idempotent Run"| Neon
    AIService -->|"HTTPS + Server API Key"| Gemini
```

### 3.3 Security & Privacy Principles
- **Zero Client-Side Secrets:** API Key Gemini dan Database URL hanya ada di environment variables server Vercel.
- **Email Whitelist Guard:** Pada callback login Better Auth, hanya email yang terdaftar di `ALLOWED_EMAILS` yang diizinkan membuat sesi.
- **Zero Receipt Storage:** Gambar struk yang dikirim ke `/api/ai/scan-receipt` hanya diproses di memori (diteruskan ke Gemini Flash) lalu langsung dibuang setelah JSON diekstrak.
- **Public Share Link Isolation:**
  - Menggunakan *cryptographically random token* (minimal 21 karakter URL-safe `nanoid` / 128-bit entropy).
  - Halaman `/owe/[token]` dipasangi meta `noindex, nofollow` dan diblokir di `robots.txt`.
  - Hanya mengembalikan DTO terbatas (nama pemilik, instruksi rekening yang **secara eksplisit** diisi di Settings, rincian tagihan milik kontak tersebut). **Tidak pernah** mengekspos saldo dompet, transaksi pribadi, atau data teman lain.
  - Pemilik dapat me-*rotate* (reset link lama) atau menonaktifkan link kapan saja.
- **AI Privacy Note:**
  - *Free Tier Gemini* bernilai Rp0 dengan catatan Google dapat menggunakan prompt/foto untuk peningkatan produk (aman karena hanya berisi teks belanja/struk makan, tanpa kredensial/saldo).
  - *Paid Tier (Pay-as-you-go)* dapat diaktifkan kapan saja tanpa ubah kode (~Rp1.000–Rp3.000/bulan untuk pemakaian pribadi) jika menginginkan *zero-data-training*.

---

## 4. Core Functional Specifications

### F1. Multi-Wallet & Transfers
- User dapat membuat, mengedit, dan mengarsipkan dompet (`Bank`, `E-Wallet`, `Cash`, `Credit Card`).
- Setiap dompet menyimpan `initial_balance` dan `current_balance` (dalam `BIGINT` Rupiah utuh, tanpa floating-point).
- **Transfer antar dompet** (mis. BCA → GoPay + opsional biaya admin Rp2.500):
  - Mengurangi saldo dompet asal (`amount + admin_fee`) dan menambah saldo dompet tujuan (`amount`).
  - Dicatat sebagai `type = 'transfer'` sehingga **tidak** dihitung sebagai *Expense* atau *Income* pada laporan bulanan (hanya `admin_fee`, jika ada, yang bisa dicatat sebagai expense biaya admin).

### F2. LLM Natural Language Quick Add
- **Input:** Teks bebas dalam Bahasa Indonesia, Inggris, atau campuran.
  - Contoh: `"28 rb kopi kenangan tadi jam 2"`, `"beli bensin 150k pakai bca"`, `"gaji masuk 12jt mandiri"`.
- **Context yang dikirim backend ke Gemini Flash:**
  - `current_datetime` dengan timezone `Asia/Jakarta` (agar *"tadi jam 2"*, *"kemarin malam"*, *"barusan"* akurat).
  - Daftar `wallets` milik user (`id`, `name`, `aliases`) + `default_wallet_id`.
  - Daftar `categories` milik user (`id`, `name`, `type`).
- **Output (Zod Structured JSON):**
  - `type`: `'expense' | 'income' | 'transfer'`
  - `amount`: integer (Rupiah)
  - `merchant`: string (e.g., `"Kopi Kenangan"`)
  - `category_id`: UUID (matched from user's list)
  - `wallet_id`: UUID (matched or default wallet)
  - `occurred_at`: ISO 8601 timestamp
  - `note`: string (opsional)
  - `confidence`: `'high' | 'medium' | 'low'`
- **UX Confirmation Flow:**
  - Hasil parsing muncul dalam **Preview Card** (bottom sheet) yang langsung bisa di-tap **Save** (1 tap) atau diedit cepat field mana pun (nominal, dompet, kategori, jam) sebelum masuk DB.
  - Jika LLM error / rate-limited, UI otomatis beralih halus ke tab **Manual Form** tanpa kehilangan teks yang sudah diketik.

### F3. Receipt Scan (Vision) → Split Bill → Auto Receivables

#### Sequence Flow
```mermaid
sequenceDiagram
    actor User
    participant PWA as iPhone PWA
    participant API as Next.js API
    participant AI as Gemini Flash Vision
    participant Engine as Split Bill Engine
    participant DB as Neon PostgreSQL

    User->>PWA: Take photo / pick receipt image
    PWA->>PWA: Compress image in browser (4MB to ~300KB JPEG)
    PWA->>API: POST /api/ai/scan-receipt (base64 / FormData)
    API->>AI: Extract items, qty, unit_price, tax, service, discount, total
    AI-->>API: Structured JSON (validated via Zod)
    Note over API: Discard image buffer immediately
    API-->>PWA: Parsed receipt draft + checksum status

    User->>PWA: Review/edit items, pick participants, assign items (many-to-many) or Even Split
    PWA->>PWA: Live preview per-person totals (client mirror of deterministic math)
    User->>PWA: Choose payer wallet & tap "Save Split Bill"

    PWA->>API: POST /api/split-bills
    API->>Engine: Re-calculate shares, proportional tax/service/discount & rounding
    API->>DB: BEGIN ACID TRANSACTION
    DB->>DB: 1. Deduct payer wallet by total cash_amount
    DB->>DB: 2. Insert transaction (cash_amount = total, personal_amount = owner share)
    DB->>DB: 3. Insert split_bills, split_bill_items & item_assignments
    DB->>DB: 4. Insert receivables for each friend (status = unpaid)
    DB-->>API: COMMIT OK
    API-->>PWA: Saved bill + WA copy text + Public share links
```

#### Deterministic Split Bill Math Rules (WAJIB di Kode, Bukan LLM)
1. **Checksum Guard:** Saat hasil scan muncul, sistem memvalidasi:
   $$\text{calculated\_total} = \sum (\text{item\_subtotal}) + \text{tax} + \text{service\_charge} - \text{discount}$$
   Jika berbeda dari `receipt_total` yang dibaca AI, UI menampilkan banner peringatan kuning (*"Sum differs by Rp X — please check items or tax"*) agar user bisa koreksi sebelum split.
2. **Many-to-Many Item Assignment:**
   - Setiap item dapat di-assign ke **1 atau lebih partisipan** (`owner` dan/atau daftar `contacts`).
   - Jika 1 item seharga `item_subtotal` di-assign ke $k$ orang (mis. 1 Pizza Rp90.000 dibagi 3 orang), maka porsi dasar tiap orang untuk item tersebut adalah $\frac{\text{item\_subtotal}}{k}$ (Rp30.000/orang).
   - 1 orang dapat memiliki banyak item sekaligus (termasuk campuran item pribadi dan item sharing).
3. **Proportional Tax, Service Charge & Discount:**
   - Misal subtotal dasar partisipan $i$ adalah $S_i$, dan total subtotal seluruh item adalah $S_{\text{total}} = \sum S_i$.
   - Bobot proporsi partisipan $i$: $w_i = \frac{S_i}{S_{\text{total}}}$.
   - Porsi biaya tambahan & diskon partisipan $i$:
     $$\text{Extra}_i = w_i \times (\text{tax} + \text{service\_charge} - \text{discount})$$
   - Total mentah partisipan $i$: $\text{Raw}_i = S_i + \text{Extra}_i$.
4. **Exact Rupiah Rounding (Largest-Remainder Method):**
   - Karena Rupiah menggunakan bilangan bulat (`BIGINT`), pembulatan menggunakan metode *Largest Remainder*: semua $\text{Raw}_i$ dibulatkan ke bawah (`floor`), lalu sisa selisih Rupiah (`receipt_total - sum(floor)`) didistribusikan `+1` per orang berdasarkan pecahan desimal terbesar.
   - **Garansi:** Jumlah seluruh porsi partisipan **selalu 100% sama persis** dengan total struk!
5. **Mode Quick Even Split:**
   - Alternatif cepat tanpa assign per item: pilih partisipan (termasuk/tidak termasuk owner), total struk dibagi rata ke $N$ orang dengan metode pembulatan yang sama.

#### Accounting Integrity Rules (Anti Saldo Kacau)
> [!IMPORTANT]
> **Contoh:** Total makan Rp300.000 dibayar pakai **BCA**. Porsimu Rp100.000, Budi Rp120.000, Andi Rp80.000.
> - **Dompet BCA:** berkurang `-Rp300.000` *(sesuai mutasi bank asli)*.
> - **Analytics Expense & Budget Makan:** hanya bertambah `+Rp100.000` *(menggunakan `personal_amount`, bukan `cash_amount`!)*.
> - **Receivables:** tercipta piutang Budi `Rp120.000` (`unpaid`) dan Andi `Rp80.000` (`unpaid`).
> - **Saat Budi transfer balik Rp120.000 ke GoPay:**
>   - Dompet GoPay bertambah `+Rp120.000`.
>   - Piutang Budi berubah menjadi `paid`.
>   - Dicatat sebagai `type = 'receivable_settlement'` sehingga **TIDAK** dihitung sebagai pemasukan (*Income*) bulanan!

### F4. Receivables, WA Copy & Public Shareable Debt Link
- **Receivables Tab:**
  - Ringkasan KPI di atas: **Total Outstanding Receivables** (total semua yang belum dibayar teman).
  - Daftar **Contacts** dengan total sisa piutang per orang (urut dari yang terbesar / terlama).
  - Tap 1 Contact → melihat riwayat seluruh bill yang belum lunas & sudah lunas, tombol **Record Payment** (Full / Partial + pilih dompet tujuan), tombol **Copy WA Reminder**, dan tombol **Share Link / Manage Link**.
- **Public Shareable Debt Page (`/owe/[contactShareToken]`):**
  - **Tanpa login.** Bisa langsung dibuka teman dari WhatsApp di browser HP mereka.
  - Menampilkan:
    1. Header ramah: *"Hi Budi, here is your balance with Steven"*.
    2. **Total Remaining Balance** dalam kartu besar & jelas.
    3. **Payment Details Card:** Bank / E-Wallet yang dikonfigurasi pemilik di Settings (mis. `BCA — 1234567890 a.n. Steven`) lengkap dengan tombol **1-Tap Copy Account Number**.
    4. **Unpaid & Partially Paid Bills List:** Tiap bill bisa di-expand untuk melihat:
       - Nama restoran/merchant & tanggal.
       - Daftar item yang dipesan Budi (termasuk penanda `"Shared with 3 people"` untuk item patungan).
       - Rincian proportional Tax, Service Charge, Discount, serta status jika sudah bayar sebagian (*Paid Rp50.000 / Remaining Rp70.000*).
    5. Tab kecil *"Settled History"* (opsional menampilkan 5 pelunasan terakhir sebagai bukti sudah lunas).
- **Format Template "Copy WA Bill":**
  ```text
  Hi Budi! Here's the split bill for Sate Khas Senayan (14 Dec):
  • Nasi Goreng Spesial: Rp45.000
  • Es Teh Manis: Rp15.000
  • Tahu Telor (shared ÷3): Rp12.000
  • Tax & Service: Rp11.160
  Total for this bill: Rp83.160

  Total open balance with me: Rp120.000
  Details & payment info: https://yourapp.vercel.app/owe/x9K2mP...
  Transfer to: BCA 1234567890 (a.n. Steven)
  ```

### F5. Monthly Budgets per Category
- User menetapkan limit bulanan (mis. *Food & Drink*: Rp2.500.000, *Transport*: Rp800.000).
- Kalkulasi real-time menggunakan `SUM(personal_amount)` dari transaksi `expense` pada bulan berjalan (sehingga uang talangan split bill tidak membuat budget terlihat jebol).
- Visual status:
  - `< 80%`: Hijau / Biru normal.
  - `80% – 99%`: Kuning/Amber (*Approaching limit*).
  - `≥ 100%`: Merah (*Over budget by Rp X*).

### F6. Recurring Transactions
- User membuat aturan berulang: `type` (`expense` / `income`), `amount`, `wallet_id`, `category_id`, `merchant`, `frequency` (`daily | weekly | monthly | yearly`), `day_of_month` (menangani akhir bulan seperti tgl 31 di bulan Februari → otomatis jatuh di tgl 28/29), `next_run_date`, `is_active`.
- **Execution Mechanism (Zero Miss, Zero Duplicate):**
  - Dijalankan oleh **Vercel Daily Cron** (`GET /api/cron/recurring`, diproteksi `CRON_SECRET`) **DAN** dicek ringan secara *lazy catch-up* saat user membuka aplikasi jika ada `next_run_date <= today`.
  - Menggunakan kolom unik `recurring_run_key` (`recurring_rule_id + scheduled_date`) pada tabel `transactions` sehingga secara database **mustahil terjadi double-posting**.

### F7. iOS Shortcuts Integration
- Di **Settings → iOS Shortcuts**, user dapat men-generate **Personal API Token** (disimpan dalam bentuk *SHA-256 hash* di DB, bisa di-revoke/regenerate kapan saja).
- Endpoint: `POST /api/shortcuts/quick-add`
  - Header: `Authorization: Bearer <personal_token>`
  - Body: `{ "text": "28 rb kopi kenangan tadi jam 2", "autoSave": true }`
  - Flow: Parse via Gemini Flash → jika `autoSave: true` dan `confidence !== 'low'`, langsung simpan ke DB & potong saldo dompet → kembalikan ringkasan singkat `"Saved: Kopi Kenangan -Rp28.000 (GoPay)"` untuk ditampilkan sebagai notifikasi iPhone!
  - Di halaman Settings juga disediakan panduan singkat 4 langkah cara setup di aplikasi Apple Shortcuts (Action Button / Lock Screen).

### F8. Privacy Mode ("Hide Balance")
- Ikon mata (*Eye / EyeOff*) di pojok kanan atas layar Home (dan tersedia di header halaman utama lain).
- Saat aktif: seluruh angka saldo dompet, total net worth, nominal transaksi, budget, dan piutang disamarkan menjadi `Rp ••••••` dengan transisi halus.
- Preferensi disimpan di `localStorage` (default: tampil, atau bisa diatur selalu tersembunyi saat buka app).

---

## 5. Database Schema (Neon PostgreSQL + Drizzle ORM)

### 5.1 Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ wallets : owns
    users ||--o{ categories : owns
    users ||--o{ contacts : manages
    users ||--o{ payment_profiles : configures
    users ||--o{ transactions : records
    users ||--o{ budgets : sets
    users ||--o{ recurring_rules : schedules
    users ||--o{ api_tokens : creates

    wallets ||--o{ transactions : funds
    wallets ||--o{ transactions : receives_transfer
    categories ||--o{ transactions : classifies
    categories ||--o{ budgets : tracks

    transactions ||--o| split_bills : has_receipt_detail
    split_bills ||--|{ split_bill_items : contains
    split_bill_items ||--|{ split_bill_item_assignments : assigned_to
    contacts ||--o{ split_bill_item_assignments : shares_item

    split_bills ||--o{ receivables : generates
    contacts ||--o{ receivables : owes
    receivables ||--o{ receivable_payments : settled_by
    transactions ||--o| receivable_payments : recorded_as

    recurring_rules ||--o{ transactions : spawns
```

### 5.2 Core Tables Specification

| Table | Key Columns & Types | Notes / Constraints |
| :--- | :--- | :--- |
| `users` | `id (uuid PK)`, `email (unique)`, `name`, `default_wallet_id (uuid?)`, `created_at` | Managed/linked with Better Auth tables (`sessions`, `accounts`, `passkeys`) |
| `wallets` | `id (uuid PK)`, `user_id (FK)`, `name`, `type (bank\|ewallet\|cash\|credit)`, `balance (bigint)`, `icon`, `color`, `is_archived (bool)` | All amounts stored as integer Rupiah (`BIGINT`) |
| `categories` | `id (uuid PK)`, `user_id (FK)`, `name`, `type (expense\|income)`, `icon`, `color`, `is_default (bool)` | Seeded with practical defaults on first login |
| `contacts` | `id (uuid PK)`, `user_id (FK)`, `name`, `phone?`, `share_token (text unique)`, `share_enabled (bool default true)` | `share_token` powers `/owe/[share_token]`, rotatable anytime |
| `payment_profiles` | `id (uuid PK)`, `user_id (FK)`, `label`, `bank_name`, `account_number`, `account_holder`, `is_default (bool)` | Explicitly configured info displayed on public `/owe/[token]` page |
| `transactions` | `id (uuid PK)`, `user_id (FK)`, `wallet_id (FK)`, `to_wallet_id (FK?)`, `category_id (FK?)`, `type (expense\|income\|transfer\|receivable_settlement)`, `cash_amount (bigint)`, `personal_amount (bigint)`, `merchant`, `note`, `raw_input`, `occurred_at (timestamptz)`, `recurring_rule_id (FK?)`, `recurring_run_key (text unique?)` | `personal_amount` drives expense analytics & budgets; `cash_amount` drives wallet balance |
| `split_bills` | `id (uuid PK)`, `user_id (FK)`, `transaction_id (FK unique)`, `merchant`, `split_mode (itemized\|even)`, `subtotal (bigint)`, `tax_amount (bigint)`, `service_amount (bigint)`, `discount_amount (bigint)`, `total_amount (bigint)`, `owner_share_amount (bigint)`, `billed_at (timestamptz)` | Receipt image is **never** persisted |
| `split_bill_items` | `id (uuid PK)`, `split_bill_id (FK)`, `name`, `quantity (int)`, `unit_price (bigint)`, `subtotal (bigint)`, `sort_order (int)` | Extracted by Vision LLM & editable by user |
| `split_bill_item_assignments` | `id (uuid PK)`, `item_id (FK)`, `assignee_type (owner\|contact)`, `contact_id (FK?)` | Many-to-many join: 1 item can have multiple assignees; 1 assignee can have multiple items. Unique constraint on `(item_id, assignee_type, contact_id)` |
| `receivables` | `id (uuid PK)`, `user_id (FK)`, `split_bill_id (FK?)`, `contact_id (FK)`, `title`, `amount_owed (bigint)`, `amount_paid (bigint default 0)`, `status (unpaid\|partial\|paid)`, `created_at` | `split_bill_id` nullable so manual direct receivables are also supported if needed |
| `receivable_payments` | `id (uuid PK)`, `receivable_id (FK)`, `transaction_id (FK unique)`, `wallet_id (FK)`, `amount (bigint)`, `paid_at (timestamptz)`, `note` | Supports full & partial settlements |
| `budgets` | `id (uuid PK)`, `user_id (FK)`, `category_id (FK)`, `month (char(7))`, `limit_amount (bigint)` | `month` format `'YYYY-MM'`, unique on `(user_id, category_id, month)` (with option to carry over from previous month) |
| `recurring_rules` | `id (uuid PK)`, `user_id (FK)`, `wallet_id (FK)`, `category_id (FK)`, `type (expense\|income)`, `amount (bigint)`, `merchant`, `frequency (daily\|weekly\|monthly\|yearly)`, `day_of_month (int?)`, `next_run_date (date)`, `is_active (bool)` | Executed idempotently via Cron + lazy catch-up |
| `api_tokens` | `id (uuid PK)`, `user_id (FK)`, `name`, `token_hash (text unique)`, `last_used_at`, `revoked_at?` | Used by iOS Shortcuts endpoint |

---

## 6. API Contract Overview

| Endpoint | Method | Auth | Responsibility |
| :--- | :--- | :--- | :--- |
| `/api/auth/*` | `GET / POST` | Public / Session | Better Auth (Google OAuth, Passkey/Face ID, Sign out) |
| `/api/dashboard` | `GET` | Session | Net worth, wallet summaries, month-to-date income/expense, recent transactions, total receivables |
| `/api/wallets` | `GET / POST` | Session | List & create wallets |
| `/api/wallets/[id]` | `PATCH / DELETE` | Session | Update / archive wallet |
| `/api/transactions` | `GET / POST` | Session | Filterable paginated list (month, wallet, category, search) & create expense/income/transfer |
| `/api/transactions/[id]` | `PATCH / DELETE` | Session | Edit/delete transaction with atomic wallet balance recalculation |
| `/api/ai/parse-text` | `POST` | Session | Natural language text → structured transaction draft (Gemini Flash + Zod) |
| `/api/ai/scan-receipt` | `POST` | Session | Compressed receipt image → itemized JSON draft + checksum (image discarded) |
| `/api/split-bills` | `POST` | Session | Run deterministic math engine + atomic DB transaction (wallet + tx + split bill + receivables) |
| `/api/split-bills/[id]` | `GET / DELETE` | Session | View split bill detail / rollback (blocked or warned if already partially settled) |
| `/api/receivables` | `GET / POST` | Session | Grouped by contact + individual unpaid/paid receivables |
| `/api/receivables/[id]/settle` | `POST` | Session | Record full or partial payment → credit chosen wallet & update receivable status |
| `/api/contacts/[id]/share-token` | `PATCH / POST` | Session | Toggle `share_enabled` or rotate `share_token` |
| `/api/public/owe/[token]` | `GET` | **Public (Token)** | Sanitized read-only debt summary, itemized bills & owner's payment profile |
| `/api/budgets` | `GET / PUT` | Session | Monthly category budgets with live spent progress (`SUM(personal_amount)`) |
| `/api/recurring` | `GET / POST / PATCH / DELETE` | Session | CRUD recurring rules |
| `/api/cron/recurring` | `GET` | `CRON_SECRET` | Daily idempotent job to materialize due recurring transactions |
| `/api/shortcuts/quick-add` | `POST` | Bearer API Token | Parse & save (or draft) transaction directly from iOS Shortcuts |

---

## 7. UI/UX & Design System (Clean iOS Native Minimalist)

### 7.1 Visual & Aesthetic Direction
- **Inspiration:** Apple Wallet & minimalist modern fintech (clean surfaces, subtle hairlines, generous whitespace, high legibility).
- **Color System (Auto Light & Dark Mode):**
  - *Light Mode:* Soft off-white canvas (`#F2F2F7` ala iOS Grouped Background), pure white cards (`#FFFFFF`), crisp slate typography (`#0F172A`).
  - *Dark Mode:* True deep OLED-friendly canvas (`#000000`), elevated dark cards (`#1C1C1E`), soft white text (`#F8FAFC`).
  - *Semantic Accents:* Primary Action (iOS Blue `#007AFF`), Income/Settled (Emerald `#34C759`), Expense (Soft Coral/Red `#FF3B30`), Warning/Partial (Amber `#FF9500`).
- **Typography:** System iOS font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, sans-serif`) dengan `font-variant-numeric: tabular-nums` wajib untuk semua angka Rupiah agar kolom nominal selalu sejajar rapi.
- **iOS PWA Ergonomics:**
  - `viewport-fit=cover` + padding dinamis `env(safe-area-inset-top)` & `env(safe-area-inset-bottom)`.
  - Interaksi utama menggunakan **Bottom Sheet Drawers** (swipe-to-dismiss) daripada modal tengah web biasa.
  - Touch target minimal `44px × 44px`, tanpa *hover-only actions*.

### 7.2 Information Architecture (Bottom Tab Bar)

5 slot di Bottom Navigation Bar (gaya iOS native, *frosted glass blur*):
1. **Home** — Net worth card (+ tombol 👁️ Hide Balance), horizontal scrollable Wallet cards, Month-to-date Cashflow summary, Mini Receivables alert card, 5 Recent Transactions.
2. **Activity** — Daftar seluruh transaksi (grouping per hari), search bar, filter by Month / Wallet / Category / Type, dan tab **Analytics** (grafik kategori & trend bulanan).
3. **`+` (Center Prominent Button)** — Membuka **Quick Action Sheet** dengan 3 mode cepat:
   - **✨ Quick AI** *(Default tab — input box + tombol mic keyboard iOS → Preview Card 1-tap Save)*.
   - **📷 Scan Receipt** *(Langsung buka kamera iPhone → masuk ke Split Bill flow)*.
   - **Manual** *(Expense / Income / Transfer)*.
4. **Receivables** — Total Piutang aktif, daftar Contacts dengan nominal utang, detail tagihan per orang, tombol **Settle**, **Copy WA**, dan **Share Link**.
5. **Plan** *(Budgets & Settings)* — Monthly Budgets per category dengan progress bar, Recurring Transactions manager, Payment Profile (rekening buat tagihan), iOS Shortcuts token setup, dan Appearance/Privacy preferences.

### 7.3 Key Screen Flows (Split Bill UX)
Agar fitur tersulit (**Many-to-Many Split Bill**) tetap terasa ringan di layar iPhone:
1. **Step 1 — Scan & Verify:** Daftar item muncul sebagai card editable; di bagian bawah ada *Subtotal, Tax, Service, Discount, Total* + indikator checksum hijau/kuning.
2. **Step 2 — Pick People:** Pilih mode **By Item** atau **Even Split**. Tap chip nama teman dari daftar `Contacts` (atau `+ New Contact` inline tanpa pindah halaman). `Me (Owner)` terpilih otomatis.
3. **Step 3 — Tap-to-Assign (Many-to-Many):**
   - Setiap item menampilkan avatar/inisial bulat kecil di bawahnya (`Me`, `Budi`, `Andi`).
   - User cukup tap chip nama di tiap item untuk *toggle* siapa saja yang ikut item itu (bisa 1 orang, bisa 3 orang sekaligus — otomatis muncul label kecil `÷3 · Rp30.000/ea`).
   - Tersedia shortcut kecil `"Assign All"` pada item sharing (seperti *Sharing Platter* atau *Service*).
4. **Step 4 — Review & Save:** Ringkasan final per orang (porsi item + pajak/service proporsional), pilih dompet pembayaran (`Paid with: BCA`), tap **Save Split Bill** → langsung muncul **Success Sheet** dengan tombol **Copy WA Message** & **Copy Public Link** untuk masing-masing teman!

---

## 8. Edge Cases, Risks & Mitigations

| Risk / Edge Case | Mitigation Strategy |
| :--- | :--- |
| **Vision LLM salah baca angka di struk pudar** | Checksum validation otomatis (`sum(items) + tax + service - discount == total`) + semua field item & pajak 100% bisa diedit cepat sebelum split. |
| **Selisih pembulatan Rp1–Rp5 saat bagi rata/proporsional** | Gunakan algoritma *Largest-Remainder Rounding* di Split Bill Engine agar total porsi selalu persis sama dengan total struk. |
| **Gemini Free Tier kena rate limit / error** | Bungkus AI dalam `aiService` abstraction; tampilkan toast ramah dan fallback instan ke form manual (teks tidak hilang). |
| **User mengedit/menghapus split bill yang sudah sebagian dibayar** | Blokir penghapusan langsung jika sudah ada `receivable_payments`, minta user hapus/batalkan payment terlebih dahulu agar saldo dompet tidak korup. |
| **Tanggal recurring tgl 31 di bulan 28/30 hari** | Clamp ke hari terakhir bulan tersebut (`min(day_of_month, lastDayOfMonth)`) + `recurring_run_key` unik mencegah double-posting. |
| **Link publik `/owe/[token]` tersebar ke orang yang salah** | Token acak 128-bit+, `noindex`, zero exposure ke saldo pemilik, serta tombol **Reset Link** & **Disable Link** per contact. |
| **Foto iPhone HEIC / ukuran 5–8 MB lambat di-upload** | Kompres & konversi ke JPEG max lebar `1600px` (~250–350 KB) di sisi browser sebelum dikirim ke API. |

---

## 9. Phased Implementation Roadmap

### Phase 1 — Core Foundation & iOS PWA Shell
- Setup Next.js (App Router, TypeScript, Tailwind, shadcn/ui) + PWA manifest & iOS safe-area layout.
- Setup Neon PostgreSQL + Drizzle ORM schema & migrations + seed default categories.
- Setup Better Auth (Google OAuth + Email Whitelist + Passkey/Face ID).
- Implement Multi-Wallet CRUD, Manual Transactions (Expense/Income/Transfer), Home Dashboard, Activity list, dan **Hide Balance** mode.

### Phase 2 — AI Quick Add & iOS Shortcuts
- Bangun `aiService` abstraction dengan Google Gemini Flash + Zod structured output.
- Implement `/api/ai/parse-text` + Quick AI bottom sheet dengan **1-tap Confirmation/Edit Preview Card**.
- Implement Personal API Token management + `/api/shortcuts/quick-add` + panduan setup iOS Shortcuts di Settings.

### Phase 3 — Vision Receipt Scan, Split Bill & Public Debt Link
- Implement client-side image compression + `/api/ai/scan-receipt` (Vision LLM, image discarded).
- Bangun **Deterministic Split Bill Engine** (many-to-many item assignment, even split, proportional tax/service/discount, largest-remainder rounding) + unit tests untuk semua kasus matematika!
- Implement atomic `/api/split-bills`, Receivables dashboard, full/partial settlement flow, WA message formatter, Payment Profile settings, dan public read-only page `/owe/[token]`.

### Phase 4 — Planning, Automation & Polish
- Implement Monthly Budgets per category (berbasis `personal_amount`) + progress bar peringatan.
- Implement Recurring Transactions CRUD + Vercel Daily Cron & lazy catch-up.
- Tambahkan Analytics charts (Recharts: spending breakdown by category & monthly cashflow).
- End-to-end testing di Safari iPhone asli (*Add to Home Screen*, kamera, Face ID Passkey, Shortcuts, Dark/Light mode).
