# Analisa Modul 5 IPL: Implementasi *Disciplined Vibe Coding* & Prinsip S.O.L.I.D. pada VOKTRA-Desktop

**Sumber Acuan:** *Modul 5. Paradigma Vibe Coding, Penyusunan PRD, dan Rekayasa Konteks* (`MODUL 5 IPL.pdf` — Laboratorium Jurusan Informatika, Universitas Jenderal Achmad Yani)  
**Produk Target:** **VOKTRA-Desktop** (React 19 + TypeScript Strict + Vite + TanStack Router/Query + Zustand + Tailwind CSS v4)  
**Tanggal:** 17 Desember 2026  

---

## 1. Analisa Mendalam *MODUL 5 IPL.pdf*

Modul 5 merumuskan pergeseran peran pengembang di era *AI-Native Software Engineering*: manusia bertindak sebagai **pengarah visi produk, arsitek sistem, dan penjaga kualitas**, sementara LLM/agen AI bertindak sebagai **eksekutor teknis**. Modul ini membedakan dua spektrum utama:

| Aspek | *Pure Vibe Coding* | *Disciplined Vibe Coding* (Diterapkan di VOKTRA-Desktop) |
| :--- | :--- | :--- |
| **Tujuan** | Eksplorasi spontan / prototipe sekali pakai (*throwaway*). | Aplikasi skala produksi yang stabil, aman, dan dapat dipelihara. |
| **Peran Spesifikasi** | Tanpa PRD; mengandalkan satu *prompt* raksasa. | Menggunakan `PRD.md` & `todo.md` sebagai *Single Source of Truth*. |
| **Memori & Konteks AI** | Mengandalkan ingatan chat; rentan *context rot*. | Memakai *Context Priming* (`AGENTS.md`, `CLAUDE.md`) dan aturan *Satu Fitur, Satu Sesi Chat*. |
| **Arsitektur & Kualitas** | *Accept All* tanpa meninjau struktur kode (*spaghetti code*). | Mengikat prinsip **S.O.L.I.D.**, pemisahan **MVC / Clean Architecture**, **Clean Code**, dan **Defensive Programming**. |
| **Version Control** | Jarang *commit*, berisiko merusak fitur berjalan (*regression*). | Branch fitur terpisah (`feat/*`), *commit* per sub-fitur terverifikasi, `.gitignore` melindungi `.env`. |
| **Verifikasi & Keamanan** | Fokus *happy path*; rawan kredensial bocor & otorisasi lemah. | Siklus **Explore → Plan → Implement → Verify → Commit**, pengujian otomatis, & audit keamanan. |

---

## 2. Pemetaan 6 Tahap *Disciplined Vibe Coding* ke VOKTRA-Desktop

1. **Tahap 1 — Perumusan Ide & Penyusunan `PRD.md` + `todo.md`:**
   - `PRD.md` di root repositori disusun padat dan teknis dengan 4 elemen wajib Modul 5: *Core User Flows*, *Data Model & Schema*, *Tech Stack & Constraints (Anti-Patterns)*, dan *Acceptance Criteria*.
   - `todo.md` memecah pekerjaan secara *vertical slicing* dari Fase 0 hingga Task 7 agar setiap tugas kecil dapat diselesaikan dan diverifikasi tuntas.
2. **Tahap 2 — Rekayasa Konteks (*Context Priming*):**
   - `AGENTS.md` dan `CLAUDE.md` disiapkan di root proyek sebelum penulisan kode aplikasi dimulai, sehingga setiap sesi agen AI otomatis mewarisi aturan **S.O.L.I.D.**, **Clean Code**, **Defensive Programming**, dan **WCAG 2.1 AA**.
3. **Tahap 3 — Scaffolding Awal & UI Prototyping:**
   - Fondasi Opsi 1 (React 19 + TypeScript Strict + Vite + Tailwind CSS v4 + Vitest) dibangun terlebih dahulu dengan Mode Demo lokal (`VITE_USE_MOCK_API=true`) sebelum dihubungkan ke backend NestJS.
4. **Tahap 4 — Siklus Iteratif *Explore → Plan → Implement → Verify → Commit*:**
   - Setiap Task di `todo.md` dikerjakan di branch Git tersendiri (misal `feat/core-foundation-solid`). Agen wajib membaca file terkait dan memaparkan rencana (*Plan Mode*) sebelum mengedit kode, lalu memverifikasi dengan `tsc --noEmit`, `npm test`, dan `npm run build` sebelum melakukan `git commit`.
5. **Tahap 5 — Debugging Berbasis Observabilitas & Pengujian Otomatis:**
   - Setiap modul domain dan strategi dilengkapi unit test Vitest (serta E2E Playwright pada fase integrasi). Bug didiagnosa dengan *stack trace*, log jaringan, dan hasil test—bukan menebak.
6. **Tahap 6 — Audit Keamanan, Refactoring & Deployment:**
   - Audit akhir memastikan tidak ada duplikasi logika, tidak ada token sensitif di `localStorage`/kode sumber, header CSP aktif, dan seluruh kasus uji `TC-W01`–`TC-W16` lulus.

---

## 3. Cetak Biru Penerapan Prinsip **S.O.L.I.D.** di VOKTRA-Desktop

### 3.1 Single Responsibility Principle (SRP)
Setiap modul/kelas hanya memiliki **satu alasan untuk berubah**:
- `src/core/domain/errors.ts` & `validators.ts`: Khusus validasi aturan domain dan error terstruktur (tanpa logika UI atau HTTP).
- `src/core/theme/themeStrategies.ts`: Khusus definisi token warna, strategi tema, dan kalkulasi kontras WCAG.
- `src/core/audio/repeatStrategies.ts`: Khusus perhitungan indeks antrean berikutnya berdasarkan mode repeat.
- `src/App.tsx` & komponen di `features/*/presentation/`: Khusus merender antarmuka React (*View*) dan meneruskan aksi pengguna ke *Controller/Store*.

### 3.2 Open/Closed Principle (OCP)
Sistem terbuka untuk ekstensi, tetapi tertutup untuk modifikasi kode inti yang sudah teruji:
- **Anti-Pattern yang Dilarang:** Percabangan `if/else` atau `switch` bertingkat berbasis tipe (`instanceof` / string literal) yang tersebar di banyak file untuk menghitung perilaku *Repeat* atau *Accent Theme*.
- **Solusi VOKTRA-Desktop:**
  - `IRepeatStrategy` (`OffRepeatStrategy`, `OneRepeatStrategy`, `AllRepeatStrategy`) dikelola melalui `RepeatStrategyRegistry`. Menambah mode baru (misal `SmartShuffleRepeat`) cukup mendaftarkan kelas strategi baru tanpa mengubah pemanggil.
  - `IAccentThemeStrategy` (`SpotifyBlueTheme`, `ElectricCyanTheme`, `RebelCrimsonTheme`, `StudioAmberTheme`, `MonochromeSilverTheme`) dikelola melalui `ThemeRegistry`. Menambah tema aksen baru cukup mendaftarkan implementasi baru.

### 3.3 Liskov Substitution Principle (LSP)
Setiap implementasi/subclass dapat menggantikan kontrak induknya tanpa merusak perilaku yang diharapkan pemanggil:
- Seluruh implementasi `IRepeatStrategy` menjamin kontrak `nextIndex(currentIndex, queueLength)` mengembalikan `number` valid (`0 <= idx < queueLength`) atau `null` jika selesai/kosong—tidak pernah melempar *out-of-bounds*.
- Seluruh implementasi `IAccentThemeStrategy` menentukan pasangan `accentHex` + `onAccentHex` masing-masing (mis. `#FFFFFF` di `#0000EE` untuk `SpotifyBlueTheme`, `#000000` untuk aksen terang) dan menjamin `contrastRatio(onAccentHex, accentHex) >= 4.5` (kepatuhan WCAG 2.1 AA, lihat [DESIGN.md](../DESIGN.md)).
- `MockAuthRepository` dan `RemoteAuthRepository` mematuhi kontrak `IAuthRepository` secara identik sehingga dapat ditukar transparan melalui *Dependency Injection*.

### 3.4 Interface Segregation Principle (ISP)
Klien tidak boleh dipaksa bergantung pada metode yang tidak digunakannya. Antarmuka besar dipecah menjadi kontrak ramping:
- Audio dipecah menjadi: `IAudioTransport` (`play`, `pause`, `seek`, `next`, `previous`), `IVolumeController` (`setVolume`, `toggleMute`), `IQueueManager` (`setQueue`, `addToQueue`, `removeFromQueue`, `reorderQueue`), dan `IRepeatStrategy`.
- Autentikasi dipecah menjadi: `ITokenStore` (manajemen token di memori), `IAuthSessionReader` (baca status sesi), dan `IAuthActions` (`login`, `register`, `logout`).

### 3.5 Dependency Inversion Principle (DIP)
Modul tingkat tinggi (*Application / UI*) bergantung pada **abstraksi (`src/core/contracts/`)**, bukan implementasi konkret:
- Perakitan implementasi konkret (`ThemeRegistry`, `RepeatStrategyRegistry`, `InMemoryTokenStore`, dan nantinya `Mock*`/`Remote*` Repository) dipusatkan di `src/core/di/container.ts`.
- Komponen UI tidak pernah mengimpor detail *storage* atau *HTTP client* secara langsung.

---

## 4. Pemisahan Arsitektur (MVC / Feature-First), *Clean Code* & *Defensive Programming*

1. **Pemisahan Tegas Model – View – Controller (dalam Feature-First Clean Architecture):**
   - **Model (`domain/` & `data/`):** Entitas data, aturan validasi, dan akses sumber data (API/Mock).
   - **Controller / State (`application/` / Zustand & TanStack Query hooks):** Orkestrasi alur data antara Model dan View.
   - **View (`presentation/` & `App.tsx`):** Komponen React murni untuk tampilan.
2. **Disiplin *Clean Code*:**
   - Penamaan konsisten: kata benda (`UserSummary`, `ThemeRegistry`) untuk tipe/kelas/variabel, kata kerja (`assertValidEmail`, `createCoreContainer`) untuk fungsi/metode.
   - Fungsi ringkas dan berfokus satu tugas (`<= 25` baris bila memungkinkan) dengan *early return*.
   - Dilarang menulis *noise comments* atau *journal comments*; komentar hanya untuk menjelaskan **mengapa** (*why*) bila tidak langsung terlihat.
3. **Disiplin *Defensive Programming* & Keamanan:**
   - Semua input publik (username, email, password, judul playlist, durasi, volume) divalidasi dengan *guard clauses* dan melempar `DomainValidationError` yang terstruktur.
   - File `.env*` dilindungi oleh `.gitignore` sejak *commit* pertama; konfigurasi disuntikkan via `import.meta.env` melalui `src/core/config/env.ts`.
