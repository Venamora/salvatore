# Design System & UI/UX Specification (DESIGN.md)
## Salvatore — Personal Money Tracker & Smart Split-Bill PWA

> **Status:** Draft v1.0 (Aligned with `docs/PRD.md`)  
> **Design Direction:** Clean iOS Native Minimalist + Selective Apple Liquid Glass  
> **Primary Platform:** iPhone Safari PWA (`display: standalone`) + Responsive Desktop  
> **UI Language:** English  

---

## 1. Visual Philosophy & Core Principles

**Salvatore** dirancang untuk terasa seperti aplikasi bawaan iOS modern (terinspirasi **Apple Wallet** dan **Apple Liquid Glass**) dengan prioritas utama pada **kecepatan baca angka**, **kenyamanan ibu jari (*thumb-zone ergonomics*)**, dan **estetika kaca transparan yang bersih tanpa mengorbankan keterbacaan**.

### 4 Prinsip Desain Utama
1. **Selective Liquid Glass (Bukan Glass di Semua Tempat):**
   - Efek *Liquid Glass* (translucent blur + specular rim highlight) difokuskan pada elemen melayang & vokal: **Floating Bottom Navbar**, **Elevated Center `+` Orb**, **Hero Net Worth Card**, **Bottom Sheet Drawers**, dan **Sticky Blur Header**.
   - Konten daftar transaksi, form input, dan rincian split bill berdiri di atas **permukaan solid yang bersih** (*high-contrast cards*) agar angka Rupiah dan nama item terbaca tajam dalam kondisi cahaya apa pun.
2. **Thumb-First iOS Ergonomics:**
   - Aksi paling sering (**Quick AI Add**, **Scan Receipt**, berpindah tab) berada di 25% area terbawah layar.
   - Modal/dialog web klasik diganti sepenuhnya dengan **iOS Bottom Sheet Drawers** yang bisa di-*swipe down*.
3. **Numerical Precision & Clarity:**
   - Semua nominal uang wajib memakai `font-variant-numeric: tabular-nums` dengan pemisah ribuan titik (`Rp 28.000`), tanda arah yang jelas (`+` hijau untuk masuk, `-` netral/merah lembut untuk keluar), serta dukungan **1-tap Hide Balance** (`Rp ••••••`).
4. **Effortless Dual-Theme (Auto Light & Dark):**
   - Mengikuti tema sistem iPhone secara otomatis (`prefers-color-scheme`) dengan opsi override manual di Settings (`System | Light | Dark`).

### Referensi Visual Floating Liquid Glass Navbar
![Floating Liquid Glass Navbar Reference](./assets/navbar-reference.jpg)

Karakter visual kunci dari referensi di atas yang diterapkan pada navbar Salvatore:
- Bentuk kapsul penuh (`rounded-full`) yang **melayang terpisah** di atas tepi bawah layar (bukan bar *sticky* yang menempel rata ke dasar layar).
- Lapisan kaca transparan dengan *backdrop blur* kuat dan **specular rim highlight** tipis terang di sisi luar (terutama lengkungan atas & sudut samping).
- **Icon-only tanpa teks label** menggunakan garis ikon monoline tipis (`1.75px`) yang lapang dan simetris.
- **Modifikasi signature Salvatore:** Slot tengah adalah tombol **`+`** berbentuk orb kaca **Ocean Blue** yang diposisikan **sedikit naik/mengambang di atas garis atas pil kaca** secara proporsional agar langsung mengundang aksi input cepat.

---

## 2. Color System & Design Tokens

Semua warna didefinisikan sebagai CSS Custom Properties di `app/globals.css` agar transisi Light ↔ Dark Mode berjalan mulus dan konsisten dengan Tailwind CSS.

### 2.1 Brand, Surface & Semantic Tokens

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F2F2F7` | `#000000` | Latar belakang utama halaman (iOS Grouped Canvas / True OLED Dark) |
| `--surface-card` | `#FFFFFF` | `#1C1C1E` | Kartu konten solid (daftar transaksi, budget, split bill items, settings) |
| `--surface-elevated` | `#FFFFFF` | `#2C2C2E` | Elemen bertingkat di dalam kartu (input field, secondary chips, inner rows) |
| `--surface-subtle` | `#E5E5EA` | `#2C2C2E` | Track progress bar, skeleton loader, segmented control track |
| `--border-hairline` | `rgba(15, 23, 42, 0.08)` | `rgba(255, 255, 255, 0.10)` | Divider tipis antar baris transaksi & border kartu halus |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Judul, nominal utama, teks aktif |
| `--text-secondary` | `#64748B` | `#94A3B8` | Subjudul, tanggal, nama dompet, metadata |
| `--text-tertiary` | `#94A3B8` | `#64748B` | Placeholder input, label non-aktif |
| `--accent-primary` | `#007AFF` | `#0A84FF` | **iOS Ocean Blue** — Primary CTA, active tab, link, tombol `+` |
| `--accent-primary-soft` | `rgba(0, 122, 255, 0.12)` | `rgba(10, 132, 255, 0.18)` | Background badge/chip aktif, highlight halus |
| `--semantic-income` | `#16A34A` | `#34D399` | Pemasukan (`+`), status `Paid` / `Settled`, budget aman |
| `--semantic-expense` | `#DC2626` | `#FB7185` | Pengeluaran kritikal, status `Over Budget (≥100%)`, aksi hapus |
| `--semantic-warning` | `#D97706` | `#FBBF24` | Budget `80%–99%`, status `Partial` piutang, checksum warning AI |
| `--semantic-transfer` | `#475569` | `#94A3B8` | Ikon & badge transfer antar dompet (netral, bukan income/expense) |

### 2.2 Curated Apple Wallet Card Presets (Untuk Carousel Dompet)

Saat user membuat dompet baru, user memilih salah satu preset warna kartu bergaya Apple Wallet (bisa dicocokkan otomatis berdasarkan nama dompet seperti BCA/GoPay/Cash):

| Preset | Gradient / Fill | Text Color | Cocok Untuk |
| :--- | :--- | :--- | :--- |
| **Ocean Blue** | `linear-gradient(135deg, #007AFF 0%, #0051D5 100%)` | `#FFFFFF` | BCA, Bank Utama |
| **Aqua Mint** | `linear-gradient(135deg, #00A8E8 0%, #00C896 100%)` | `#FFFFFF` | GoPay, Blu, E-Wallet |
| **Royal Violet** | `linear-gradient(135deg, #6366F1 0%, #4338CA 100%)` | `#FFFFFF` | OVO, Jago, Digital Bank |
| **Sunset Coral** | `linear-gradient(135deg, #FF6B4A 0%, #E11D48 100%)` | `#FFFFFF` | ShopeePay, Debit Khusus |
| **Graphite Cash** | `linear-gradient(135deg, #334155 0%, #0F172A 100%)` | `#FFFFFF` | Cash / Tunai |
| **Obsidian Card** | `linear-gradient(135deg, #1E1E22 0%, #09090B 100%)` | `#F8FAFC` | Credit Card *(dengan rim tipis emas/silver)* |

---

## 3. Liquid Glass Material System (Exact CSS Recipes)

Agar efek kaca di iOS Safari benar-benar terlihat seperti **Liquid Glass** (bukan abu-abu kusam biasa), material kaca dibangun dari **4 lapis properti**:
1. **Translucent tint** (sedikit buram tapi tetap tembus warna di belakangnya).
2. **`backdrop-filter: blur(...) saturate(180%)`** (saturasi tinggi adalah kunci mengapa kaca Apple terlihat *vibrant* dan hidup!).
3. **Specular Rim Border** (garis luar terang halus 1px).
4. **Inner Top Specular Highlight + Ambient Drop Shadow** (pantulan cahaya di bibir atas kaca + bayangan lembut di bawahnya agar terasa melayang).

### 3.1 Glass Tier 1 — Floating Bottom Navbar (`glass-nav`)
```css
/* Light Mode */
.glass-nav {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(255, 255, 255, 0.52) 100%
  );
  -webkit-backdrop-filter: blur(24px) saturate(190%);
  backdrop-filter: blur(24px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.9),
    inset 0 -1px 1px rgba(15, 23, 42, 0.04),
    0 12px 32px -4px rgba(15, 23, 42, 0.14),
    0 4px 12px -2px rgba(15, 23, 42, 0.06);
}

/* Dark Mode */
.dark .glass-nav {
  background: linear-gradient(
    180deg,
    rgba(44, 44, 48, 0.68) 0%,
    rgba(24, 24, 28, 0.56) 100%
  );
  -webkit-backdrop-filter: blur(28px) saturate(180%);
  backdrop-filter: blur(28px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.28),
    inset 0 -1px 0.5px rgba(255, 255, 255, 0.06),
    0 16px 36px -4px rgba(0, 0, 0, 0.65),
    0 4px 14px -2px rgba(0, 0, 0, 0.4);
}
```

### 3.2 Glass Tier 2 — Elevated Center `+` Liquid Glass Orb (`glass-fab`)
Tombol `+` di tengah bukan lingkaran flat biasa, melainkan **Ocean Blue Liquid Glass Orb** yang berkilau lembut dan memantulkan cahaya atas:
```css
.glass-fab {
  background: linear-gradient(
    145deg,
    rgba(30, 144, 255, 0.92) 0%,
    rgba(0, 122, 255, 0.88) 55%,
    rgba(0, 94, 214, 0.95) 100%
  );
  -webkit-backdrop-filter: blur(16px) saturate(200%);
  backdrop-filter: blur(16px) saturate(200%);
  border: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow:
    inset 0 1.5px 1.5px rgba(255, 255, 255, 0.65),
    inset 0 -2px 4px rgba(0, 48, 135, 0.28),
    0 10px 24px -4px rgba(0, 122, 255, 0.52),
    0 4px 10px -2px rgba(0, 122, 255, 0.28);
}

.dark .glass-fab {
  background: linear-gradient(
    145deg,
    rgba(56, 158, 255, 0.92) 0%,
    rgba(10, 132, 255, 0.88) 55%,
    rgba(0, 102, 224, 0.95) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.42);
  box-shadow:
    inset 0 1.5px 1.5px rgba(255, 255, 255, 0.55),
    0 12px 28px -4px rgba(10, 132, 255, 0.58);
}
```

### 3.3 Glass Tier 3 — Hero Net Worth Card & Bottom Sheets (`glass-hero`, `glass-sheet`)
- **Hero Net Worth Card (`glass-hero`):** Diletakkan di atas *subtle ambient radial aura* (`radial-gradient` Ocean Blue lembut dengan opacity 14% di Light Mode / 22% di Dark Mode) sehingga kaca pada Hero Card membiaskan warna biru lembut yang tenang.
- **Bottom Sheet Drawer (`glass-sheet`):** Opacity sedikit lebih pekat (`rgba(255,255,255,0.88)` Light / `rgba(28,28,30,0.86)` Dark) dengan `blur(32px)` agar teks form di dalam sheet tetap super tajam tanpa gangguan konten di belakangnya.
- **Reduced Transparency Fallback:** Gunakan `@media (prefers-reduced-transparency: reduce)` untuk mengubah elemen glass menjadi solid (`#FFFFFF` / `#1C1C1E`) bagi pengguna iOS yang mengaktifkan fitur aksesibilitas *Reduce Transparency*.

---

## 4. Typography System (`Plus Jakarta Sans`)

Dimuat optimal melalui `next/font/google` dengan CSS variable `--font-jakarta` dan fallback system sans-serif.

```ts
// app/layout.tsx
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});
```

### 4.1 Type Scale

| Role | Size / Line-Height | Weight | Tracking | Example Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Balance** | `34px / 40px` | `800 (ExtraBold)` | `-0.03em` | Net Worth utama (`Rp 24.850.000`) |
| **Page Title** | `24px / 30px` | `700 (Bold)` | `-0.02em` | Header halaman (`Activity`, `Receivables`, `Plan`) |
| **Card Metric** | `20px / 26px` | `700 (Bold)` | `-0.02em` | Saldo per kartu dompet, Total Piutang |
| **Section Header** | `16px / 22px` | `700 (Bold)` | `-0.01em` | `Wallets`, `Recent Activity`, `Monthly Budgets` |
| **List Title / Body** | `15px / 20px` | `600` (title) / `400` (body) | `-0.005em` | Nama merchant (`Kopi Kenangan`), item struk |
| **Amount Row** | `15px / 20px` | `700 (Bold)` | `-0.01em` | Nominal per transaksi (`-Rp 28.000`) |
| **Metadata / Caption** | `13px / 18px` | `500 (Medium)` | `0em` | Jam transaksi, nama dompet, badge kategori |
| **Micro Tag** | `11px / 14px` | `600 (SemiBold)` | `+0.02em` | `SHARED ÷3`, `UNPAID`, `85% USED` |

### 4.2 Currency & Privacy Formatting Rules
- **Mandatory `tabular-nums`:** Terapkan class `tabular-nums` (`font-variant-numeric: tabular-nums`) pada seluruh angka mata uang, persentase, jam, dan qty.
- **Format Rupiah:**
  - Standar: `Rp 28.000`, `Rp 1.250.000` (spasi tipis / 1 spasi setelah `Rp`, pemisah ribuan `.`).
  - Compact (hanya untuk label sumbu grafik Recharts): `Rp 1,2M`, `Rp 450K`.
  - Expense row: `-Rp 28.000` (warna `--text-primary` agar layar tidak penuh warna merah yang memicu stres; warna merah khusus untuk status *Over Budget* atau peringatan).
  - Income / Settlement row: `+Rp 120.000` (warna `--semantic-income`).
- **Hide Balance Mode (`isBalanceHidden === true`):**
  - Semua angka diganti dengan `Rp ••••••` (menjaga tinggi baris agar layout tidak loncat/shift!).

---

## 5. Spacing, Geometry & iOS Safe-Area Layout

### 5.1 Border Radius (Extra-Rounded iOS Geometry)
| Element | Radius | Tailwind Class |
| :--- | :--- | :--- |
| **Floating Navbar, Pills, Chips, Badges** | `9999px` | `rounded-full` |
| **Bottom Sheet Top Corners** | `28px` | `rounded-t-[28px]` |
| **Primary Cards, Wallet Cards, Hero Glass** | `24px` | `rounded-3xl` |
| **Inner Action Tiles, Buttons, Preview Cards** | `16px` | `rounded-2xl` |
| **Text Inputs, Selectors** | `14px` | `rounded-[14px]` |
| **Small Category Icon Containers** | `12px` | `rounded-xl` |

### 5.2 Spatial Rhythm & Breakpoints
- **Base unit:** `4px`.
- **Page Horizontal Padding:** `16px` (`px-4`) pada iPhone (`375px–430px`), `24px` pada tablet/desktop.
- **Section Vertical Gap:** `20px` (`space-y-5`).
- **Card Internal Padding:** `16px` (`p-4`) untuk list/compact cards, `20px` (`p-5`) untuk Hero & Wallet cards.
- **Desktop Presentation:** Aplikasi berpusat rapi di container `max-w-[460px] mx-auto` (atau `max-w-[920px]` 2-kolom opsional di desktop lebar untuk Dashboard/Activity) sambil tetap mempertahankan Floating Glass Navbar yang elegan di bawah tengah layar.

### 5.3 iOS PWA Viewport & Scroll Clearance (Wajib!)
- Meta viewport wajib menyertakan `viewport-fit=cover`.
- Top header memakai `pt-[calc(env(safe-area-inset-top)+12px)]`.
- **Bottom Scroll Clearance:** Karena navbar melayang setinggi `62px` + jarak mengambang `12px` + protrusion tombol `+` `14px`, setiap kontainer halaman **wajib** memiliki padding bawah:
  ```css
  padding-bottom: calc(116px + env(safe-area-inset-bottom));
  ```
  sehingga item transaksi terakhir selalu dapat di-scroll naik di atas navbar kaca tanpa terpotong.

---

## 6. Signature Component: Floating Liquid Glass Bottom Navbar

Ini adalah identitas visual utama Salvatore — **1 pil kaca penuh melayang, 5 slot, icon-only tanpa teks label, dengan tombol `+` di tengah sedikit terangkat ke atas secara proporsional**.

### 6.1 Exact Geometry & Proportions

```text
                       ╭─────╮
                       │  +  │   ◄── Elevated Liquid Glass Orb (54×54px)
   ╭───────────────────┴─────┴───────────────────╮    Protrudes +14px above pill top rim
   │    [Home]   [Activity]       [People]  [Plan]│   ◄── Main Glass Capsule (h: 62px, rounded-full)
   ╰─────────────────────────────────────────────╯
          ▲
          └── Floating gap: calc(12px + env(safe-area-inset-bottom))
```

- **Outer Positioning:** `fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[400px]`
- **Main Capsule Pill:**
  - Height: `62px` (`h-[62px]`), `rounded-full`, class `.glass-nav`.
  - Grid: `grid grid-cols-5 items-center px-2` (5 kolom sama lebar untuk keseimbangan optik sempurna).
  - **Tanpa teks label** (*icon-only*), namun setiap tombol **wajib** memiliki `aria-label` (mis. `aria-label="Home"`, `aria-label="Quick Add"`) untuk aksesibilitas.
- **Center Elevated `+` Orb (Slot 3):**
  - Ukuran: `54px × 54px` (`h-[54px] w-[54px] rounded-full`), class `.glass-fab`.
  - Posisi vertikal: diangkat **`-translate-y-3.5` (`-14px`)** relatif terhadap garis tengah kapsul sehingga sekitar seperempat bagian atas orb menyembul anggun di atas rim atas pil kaca — tidak terlalu tinggi sampai terasa lepas, dan cukup naik agar langsung menonjol secara proporsional.
  - Ikon: Lucide `Plus` (`size={25}`, `strokeWidth={2.2}`, warna `#FFFFFF`).
  - Saat bottom sheet `+` terbuka: orb melakukan micro-spring `rotate(45deg)` lembut (opsional) atau `scale(0.94)`.

### 6.2 Slot & Icon Mapping (Lucide Icons — `strokeWidth={1.75}`)

| Slot | Route | Lucide Icon | `aria-label` | Active Visual State |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `/` | `Home` | `"Home"` | Frosted inner lens pill (`layoutId="navLens"`) + icon tint `--accent-primary` |
| **2** | `/activity` | `ReceiptText` | `"Activity & Analytics"` | Frosted inner lens pill + icon tint `--accent-primary` |
| **3** | *(Sheet Trigger)* | `Plus` *(in Elevated Orb)* | `"Quick Add Transaction"` | Ocean Blue Liquid Glass Orb (`-translate-y-3.5`), press scale `0.92` |
| **4** | `/receivables` | `Users` | `"Receivables"` | Frosted inner lens pill + icon tint `--accent-primary` *(+ tiny amber dot badge if unpaid receivables > 0)* |
| **5** | `/plan` | `PieChart` | `"Budgets & Settings"` | Frosted inner lens pill + icon tint `--accent-primary` |

- **Inactive Icon Style:** `size={22}`, `strokeWidth={1.75}`, warna `rgba(15, 23, 42, 0.55)` (Light) / `rgba(248, 250, 252, 0.58)` (Dark).
- **Active Inner Lens (`layoutId="navLens"`):** Kapsul mini `44px × 44px` (`rounded-full`) di belakang ikon aktif dengan fill `rgba(0, 122, 255, 0.14)` (Light) / `rgba(255, 255, 255, 0.14)` (Dark) + border tipis `rgba(255,255,255,0.4)` yang meluncur mulus dengan spring Framer Motion saat pindah tab!

---

## 7. Screen-by-Screen Layout Blueprints

### 7.1 Home (Dashboard — `/`)
Urutan vertikal dari atas ke bawah:
1. **Top Utility Bar:**
   - Kiri: Salam singkat & tanggal (`Good afternoon, Steven` / `Dec 2026`).
   - Kanan: Tombol **Privacy Toggle** (`Eye` / `EyeOff` dalam circular glass pill `38px × 38px`) + avatar mini.
2. **Hero Net Worth Card (`.glass-hero`, `rounded-3xl`, `p-5`):**
   - Di belakang kartu terdapat *soft ambient Ocean Blue glow* (`blur-3xl`, opacity halus) yang memberi pantulan elegan pada kaca.
   - Label kecil `Total Balance` → angka besar `Rp 24.850.000` (`34px ExtraBold tabular-nums`) → pill tren bulanan (`+Rp 3.200.000 this month`).
3. **Apple Wallet Card Carousel (`overflow-x-auto snap-x snap-mandatory flex gap-3`):**
   - Kartu dompet berukuran `width: 210px, height: 124px, rounded-3xl` menggunakan preset gradien Apple Wallet.
   - Tiap kartu menampilkan: ikon tipe dompet + badge (`Bank` / `E-Wallet`), nama dompet (`BCA`), saldo (`Rp 18.500.000`), dan kartu terakhir adalah tombol dashed `+ Add Wallet`.
4. **Monthly Cashflow Row (`grid-cols-2 gap-3`):**
   - 2 kartu solid (`rounded-3xl p-4`):
     - Kiri: `Income` (panah masuk hijau + nominal bulan ini).
     - Kanan: `Personal Spend` (panah keluar + nominal berbasis `personal_amount`).
5. **Active Receivables Callout Pill (Conditional — muncul jika ada piutang aktif):**
   - Strip kartu ramping (`rounded-2xl px-4 py-3.5`) dengan dot amber/biru: `"3 friends owe you · Rp 420.000"` + chevron `→` menuju tab Receivables.
6. **Recent Activity Card (Solid Grouped Card `rounded-3xl`):**
   - Header `Recent Activity` + link `See All`.
   - 5 baris transaksi terakhir: Category icon tile (`40px rounded-xl`) + Merchant & subtext (`BCA · 14:00`) + Nominal kanan (`tabular-nums`).

### 7.2 Quick Action Bottom Sheet (Triggered by Center `+` Orb)
Sheet muncul dari bawah (`rounded-t-[28px]`, `.glass-sheet`, drag-handle pill di atas) dengan **iOS Segmented Control** 3 mode:
1. **✨ AI Quick *(Default Active)*:**
   - Textarea bersih dengan placeholder contoh: `"e.g. 28 rb kopi kenangan tadi jam 2..."` + tombol submit Ocean Blue (`Parse`).
   - Loading state: subtle shimmer pulse di area preview (`1–2s`).
   - **Confirmation Preview Card:** Menampilkan hasil parsing rapi (`Kopi Kenangan`, `-Rp 28.000`, `Food & Drink`, `GoPay`, `Today, 14:00`). Setiap chip bisa di-tap untuk koreksi cepat, lalu 1 tombol besar **`Save Transaction`** di bawah.
2. **📷 Scan Receipt:**
   - Area drop/capture besar dengan tombol utama **`Take Photo`** (`capture="environment"`) dan tombol sekunder **`Choose from Library`**.
   - Begitu foto dipilih: kompresi di browser (`Compressing...` → `Reading receipt...`) lalu langsung membuka alur **Split Bill Full-Screen Sheet**.
3. **Manual:**
   - Segmented mini: `Expense | Income | Transfer`.
   - Big numeric keypad-friendly amount input (`inputMode="numeric"`), wallet selector chips, category grid, merchant & timestamp.

### 7.3 Split Bill Flow (4-Step Interactive Sheet)
- **Progress Indicator:** 4 garis tipis (*story-style progress bar*) di atas sheet.
- **Step 1 — Verify Receipt:** Merchant & date header, daftar editable item rows (`Name`, `Qty × Unit Price`, `Subtotal`) + `+ Add Item`, lalu blok footer `Tax`, `Service`, `Discount`, `Total` dengan badge **Checksum OK (hijau)** atau **Mismatch Warning (amber)**.
- **Step 2 — Participants & Mode:**
  - Segmented toggle: **`By Item`** vs **`Even Split`**.
  - Horizontal/wrapped chip selector untuk `Contacts` + tombol `+ New Person` (inline input, langsung tersimpan ke DB). `Me (You)` selalu ada di depan.
- **Step 3 — Tap-to-Assign (Many-to-Many) *(untuk mode By Item)*:**
  - Tiap item adalah kartu solid (`rounded-2xl p-3.5`):
    - Baris atas: Nama item + harga total item (`Rp 90.000`) + tombol mini `All` (assign semua orang ke item sharing ini).
    - Baris bawah: Deretan pill chip partisipan (`Me`, `Budi`, `Andi`). Tap untuk toggle on/off (berubah ke Ocean Blue fill saat aktif).
    - Jika >1 orang dipilih pada 1 item, muncul pill mikro: `Shared ÷3 · Rp 30.000/ea`.
  - Sticky bottom summary bar menunjukkan jumlah item yang belum di-assign (`2 items left`) agar tidak ada yang terlewat.
- **Step 4 — Review & Save → Success Sheet:**
  - Breakdown akhir per orang (subtotal item + proportional tax/service/discount = Exact Rupiah total).
  - Pilih dompet pembayaran (`Paid with: BCA`) & kategori pengeluaran pribadimu (`Food & Drink`).
  - Tap **`Save Split Bill`** → transisi ke **Success Sheet** berisi tombol **Copy WA Bill** & **Copy Link** untuk tiap teman!

### 7.4 Activity & Analytics (`/activity`)
- Sticky frosted header dengan segmented toggle **`Transactions | Analytics`**, pemilih bulan (`< December 2026 >`), search bar, dan filter chips (`All Wallets`, `Category`, `Type`).
- **Transactions View:** Dikelompokkan per tanggal (`Today`, `Yesterday`, `12 Dec`) dengan subtotal pengeluaran harian di kanan header tanggal.
- **Analytics View:**
  - Donut Chart (*Spending by Category*, Recharts) dengan legend bersih + persentase & nominal `tabular-nums`.
  - Bar Chart (*6-Month Income vs Personal Spend*).

### 7.5 Receivables & Contact Detail (`/receivables`)
- **Top Summary Card:** `Total Owed to You` (`Rp 420.000`) + jumlah orang yang belum lunas.
- **Contact List:** Tiap baris menampilkan inisial avatar bulat, nama kontak, jumlah bill aktif (`2 unpaid bills`), dan total nominal utang.
- **Contact Detail View:**
  - Quick Action bar 3 tombol: **`Record Payment`** (primary), **`Copy WA`**, **`Share Link`** (dengan ikon status link aktif/nonaktif + menu *Rotate Link* / *Disable Link*).
  - Daftar bill milik kontak tersebut (expandable untuk melihat item + share status) dan riwayat pelunasan.
  - **Record Payment Bottom Sheet:** Input nominal (default = sisa utang penuh, bisa diketik lebih kecil untuk *partial payment*) + pilih dompet penerima (`BCA`, `GoPay`, dll.).

### 7.6 Public Shareable Debt Page (`/owe/[token]`)
- **Standalone Clean Layout:** **TIDAK ada** Bottom Navbar, **TIDAK ada** menu login/navigasi pemilik.
- Header minimal dengan brand mark *Salvatore* + sapaan personal: `"Hi Budi, here's your summary with Steven"`.
- **Balance Card (`.glass-hero`):** Total remaining balance dalam angka besar & tegas + status pill (`2 Open Bills` atau `All Settled ✓`).
- **Transfer To Card:** Menampilkan `Payment Profile` pemilik (`BCA · 1234567890 · a.n. Steven`) + tombol **Copy Number** dengan feedback toast `"Copied!"`.
- **Bill Breakdown Accordion:** Tiap bill menampilkan merchant, tanggal, daftar item milik teman tersebut (lengkap dengan tag `Shared ÷3` jika item patungan), proportional Tax/Service/Discount, serta progress jika sudah bayar sebagian.

### 7.7 Plan — Budgets, Recurring & Settings (`/plan`)
Tersusun rapi dalam iOS Grouped Sections:
1. **Monthly Budgets:** Kartu kategori dengan progress bar bulat (`h-2.5 rounded-full`), nominal terpakai vs limit (`Rp 1.850.000 / Rp 2.500.000`), dan pewarnaan semantik otomatis (Blue/Emerald → Amber 80% → Red ≥100%).
2. **Recurring Transactions:** Daftar aturan aktif (`Spotify · Rp 54.990 · Every 1st`, `Salary · +Rp 12M · Every 25th`) dengan toggle aktif/nonaktif.
3. **Settings Group:**
   - **Payment Profiles** (rekening yang tampil di halaman `/owe/[token]` & copy WA).
   - **iOS Shortcuts Setup** (Generate/Revoke Personal API Token + panduan cepat).
   - **Appearance** (`System | Light | Dark`) & **Default Privacy Mode**.
   - **Security** (`Register Face ID Passkey` + `Sign Out`).

---

## 8. Iconography, Motion & Micro-Interactions

### 8.1 Iconography Rules
- Library: **`lucide-react`**.
- Uniform thin monoline stroke: **`strokeWidth={1.75}`** di seluruh UI (kecuali ikon `+` pada elevated orb memakai `strokeWidth={2.2}` agar tegas di atas warna biru).
- Ukuran standar: Navbar `22px`, Center `+` `25px`, List/Category tile `18px`, Inline utility `16px`.

### 8.2 Framer Motion Spring Presets
```ts
// lib/motion.ts
export const springs = {
  // Perpindahan lensa navbar & toggle chip
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.75 },
  // Bottom sheet open/close & card expand
  sheet: { type: "spring", stiffness: 320, damping: 34, mass: 0.9 },
  // Micro press feedback pada elevated '+' orb & tombol utama
  tactile: { type: "spring", stiffness: 500, damping: 28 },
} as const;
```

### 8.3 Signature Micro-Interactions
1. **Navbar Liquid Lens Slide:** Menggunakan Framer Motion `layoutId="navLens"` — saat berpindah tab, kapsul kaca lembut di belakang ikon meluncur mulus dengan kurva spring iOS.
2. **Elevated `+` Orb Tactile Press:** `whileTap={{ scale: 0.91 }}` dengan pergeseran shadow ringan sehingga terasa seperti menekan tombol fisik kaca.
3. **Hide Balance Reveal:** Transisi crossfade + subtle blur (`opacity` + `filter: blur(4px) → blur(0)`) selama `180ms` saat mengetuk ikon mata.
4. **Split Bill Chip Assignment:** Saat mengetuk nama teman pada sebuah item, chip memantul halus (`scale: 0.94 → 1`) dan angka `÷N` & total bawah langsung ter-update mulus.
5. **Respect Reduced Motion:** Bungkus root app dengan `<MotionConfig reducedMotion="user">` agar pengguna iOS yang mengaktifkan *Reduce Motion* tetap nyaman.

---

## 9. PWA Manifest & Accessibility Checklist

### 9.1 `manifest.webmanifest` & iOS Meta Tags
- `display: "standalone"`
- `orientation: "portrait"`
- `background_color`: `#F2F2F7` (Light) / `#000000` (Dark via `<meta name="theme-color" media="(prefers-color-scheme: ...)">`)
- `apple-mobile-web-app-capable="yes"`
- `apple-mobile-web-app-status-bar-style="black-translucent"` (agar konten & header menyatu sampai ke area Dynamic Island/status bar iPhone).
- App Icon: `180×180` (`apple-touch-icon.png`), `192×192`, dan `512×512` (ikon minimalis Ocean Blue gradient dengan monogram **S** / simbol kaca bersih).

### 9.2 Accessibility & Usability Guardrails
- **Icon-Only Navbar:** Wajib `aria-label` + `aria-current="page"` pada tab aktif.
- **Touch Targets:** Semua tombol interaktif, chip split bill, dan icon button minimal `44px × 44px` (*hit area* boleh lebih luas dari ikon visualnya).
- **Contrast Minimum:** Seluruh teks di atas permukaan solid dan glass wajib lolos WCAG AA (`≥ 4.5:1` untuk teks normal, `≥ 3:1` untuk teks besar/ikon aktif).
- **Keyboard & Focus Ring:** `focus-visible:ring-2 focus-visible:ring-[#007AFF]` agar tetap nyaman saat dibuka di desktop browser.
