# Penentuan & Perbandingan Pilihan Tech Stack — VOKTRA-Desktop

**Produk:** **VOKTRA-Desktop** — *"Stream Beyond the Signal."*  
**Acuan Analisa:** [ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md](ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md)  
**Tanggal:** 17 Desember 2026  

---

## 1. Kriteria Penilaian Teknis

Pemilihan *tech stack* untuk VOKTRA-Desktop dinilai berdasarkan tujuh kebutuhan spesifik aplikasi pemutar musik streaming bergaya *High-Contrast Kinetic Pop*:
1. **Performa 60 FPS & Audio Continuity:** Kemampuan mempertahankan pemutaran audio tanpa putus saat berpindah rute (*persistent player*) serta merender visualizer spektrum dan transisi miring pada `60 FPS` (`< 16,6 ms/frame`).
2. **Keamanan Autentikasi Web:** Dukungan strategi penyimpanan token yang meminimalkan risiko XSS dan sinkron dengan rotasi `refresh_token` backend `/api/v1`.
3. **Fleksibilitas Design System Persona:** Kemudahan menerapkan geometri poligonal (`clip-path`), sudut tajam (`border-radius: 0`), *skew*, dan pergantian tema dinamis (`Cyan ↔ Crimson`).
4. **Ekosistem Desktop UI:** Ketersediaan komponen teruji untuk *virtualized list* (ribuan lagu), *drag-and-drop* reorder playlist, *context menu*, dan aksesibilitas keyboard (`WCAG 2.1 AA`).
5. **Kompatibilitas Ekosistem VOKTRA:** Kemudahan integrasi dengan backend NestJS (TypeScript) melalui berbagi tipe DTO (*shared TypeScript interfaces*).
6. **Jalur Ekspansi (PWA / Native Desktop):** Potensi dikemas menjadi aplikasi desktop terinstal di Windows/macOS/Linux.
7. **Kecepatan Pengembangan & Kurva Belajar:** Produktivitas tim dan kematangan *tooling* pengujian.

---

## 2. Empat Pilihan Tech Stack

### Opsi 1 — React 19 + TypeScript + Vite (SPA Kinetik Berperforma Tinggi) ⭐ *Rekomendasi Utama*

Arsitektur *Single Page Application* (SPA) modern yang ringan, cepat, dan berfokus penuh pada interaktivitas pemutar musik desktop secara *real-time*.

| Lapisan | Teknologi Pilihan | Peran Teknis |
| :--- | :--- | :--- |
| **Core Framework & Build** | **React 19** + **TypeScript (strict)** + **Vite** | Rendering UI deklaratif, *Hot Module Replacement* instan, dan hasil build statis ringan yang mudah di-deploy ke CDN (Cloudflare Pages / Vercel / Nginx). |
| **Routing** | **TanStack Router** | Routing *type-safe* berbasis URL desktop dengan *Root Layout* persisten agar bar pemutar dan audio engine tidak pernah *unmount*. |
| **Client & Audio State** | **Zustand** | Mengelola state pemutar audio berfrekuensi tinggi (*currentTime*, *buffered*, *queue*, *volume*, *accentTheme*) di luar siklus render berat React. |
| **Server State & Cache** | **TanStack Query v5** | Caching `/home`, `/search`, `/artists/:id`, `/albums/:id`, `/playlists`, *optimistic update* untuk Like/Unlike & Reorder, serta retry jaringan otomatis. |
| **HTTP Client** | **Axios** atau **Ky** | Interceptor JWT dengan *single-flight refresh lock* untuk `401` (ekuivalen `dio_client.dart` pada proyek mobile). |
| **Styling & Animasi** | **Tailwind CSS v4** + **CSS Custom Properties** + **Motion (`motion/react`)** | Token warna CSS (`--voktra-accent`) untuk pergantian tema instan `Cyan ↔ Crimson`, ditambah kurva animasi `easeOutExpo` `[0.16, 1, 0.3, 1]` (`220–300 ms`). |
| **Audio & Visualizer** | **Native HTML5 `<audio>` + Web Audio API (`AnalyserNode`) + Canvas 2D** | Kontrol penuh atas *HTTP Range* streaming, *gapless preloading*, *visualizer* spektrum terisolasi 60 FPS, serta integrasi `navigator.mediaSession`. |
| **Desktop Primitives** | **Radix UI** (Dialog, ContextMenu, Slider) + **`@dnd-kit`** + **`@tanstack/react-virtual`** + **Lucide Icons** | Aksesibilitas keyboard/screen-reader bawaan tanpa gaya visual bawaan (*unstyled*), *drag-and-drop* reorder playlist, dan virtualisasi daftar lagu panjang. |
| **Pengujian** | **Vitest** + **React Testing Library** + **Playwright** | Unit test logika audio/state (`30s tracker`, `3s prev rule`), uji komponen & kontras, serta E2E testing di browser Chromium/Firefox/WebKit. |

- **Kelebihan:**
  - *Audio player* bersifat 100% persisten tanpa komplikasi batas *Server/Client Component*.
  - Ekosistem library desktop paling matang (`@dnd-kit`, `@tanstack/react-virtual`, `Radix UI`).
  - Berbagi tipe DTO TypeScript secara langsung dengan backend **NestJS** (`ADR-01`).
  - Dapat ditingkatkan menjadi **PWA** (*installable desktop app*) atau dibungkus **Tauri v2** kapan saja tanpa menulis ulang UI.
- **Kekurangan:**
  - Tanpa server BFF tambahan, penyimpanan `refresh_token` bergantung pada kebijakan cookie backend NestJS (`HttpOnly`) atau `sessionStorage`.
  - Tidak ada *Server-Side Rendering* (SSR) untuk preview link media sosial (kurang relevan karena katalog VOKTRA memerlukan login sesuai `FR-01`–`FR-02`).

---

### Opsi 2 — Next.js (App Router) + TypeScript + Built-in BFF

Menggunakan **Next.js 15/16 (App Router)** sebagai kerangka web sekaligus lapisan *Backend-for-Frontend* (BFF).

| Lapisan | Teknologi Pilihan | Peran Teknis |
| :--- | :--- | :--- |
| **Core & BFF** | **Next.js (App Router)** + **TypeScript** | Menyediakan UI sekaligus *Route Handlers* (`/api/auth/*`) untuk membungkus token JWT ke dalam `HttpOnly Cookie` secara aman. |
| **State & Data** | **Zustand** + **TanStack Query v5** | State audio persisten diletakkan di *Root Client Provider*. |
| **Styling & UI** | **Tailwind CSS v4** + **Motion** + **Radix UI** + **`@dnd-kit`** | Identik dengan Opsi 1 untuk komponen antarmuka Persona. |

- **Kelebihan:**
  - **Keamanan Auth Tertinggi di Web:** Route Handler Next.js dapat menyimpan `refresh_token` di `HttpOnly; Secure; SameSite=Lax` cookie tanpa harus mengubah kontrak API backend NestJS.
  - Mendukung SSR/Metadata dinamis jika suatu saat halaman publik/bagikan album dibuka.
- **Kekurangan:**
  - Membutuhkan server Node.js/Edge aktif saat runtime (tidak bisa sekadar hosting statis).
  - Pengelolaan batas `'use client'` dan mencegah *re-mount* audio player saat navigasi antar rute membutuhkan kedisiplinan lebih dibanding SPA murni.

---

### Opsi 3 — SvelteKit / Svelte 5 (Runes) + TypeScript (Ultra-Ringan)

Menggunakan **Svelte 5** (dengan sistem reaktivitas *Runes*) dan **SvelteKit** sebagai framework aplikasi web.

| Lapisan | Teknologi Pilihan | Peran Teknis |
| :--- | :--- | :--- |
| **Core Framework** | **Svelte 5 (Runes)** + **SvelteKit** + **TypeScript** | Kompilasi langsung ke DOM tanpa *Virtual DOM*, menghasilkan ukuran bundle terkecil dan pembaruan seek bar/visualizer sangat hemat memori. |
| **State & Data** | **Svelte Runes (`$state`, `$derived`)** + **TanStack Svelte Query** | Reaktivitas *fine-grained* untuk progres audio per milidetik tanpa memicu render ulang komponen sekitar. |
| **Styling & Animasi** | **Tailwind CSS v4** + **Svelte Built-in Transitions** + **Bits UI** | Transisi kinetik bawaan yang ringkas dan komponen aksesibel tanpa gaya (*headless*). |

- **Kelebihan:**
  - Ukuran bundle paling kecil dan performa DOM mentah sangat cepat untuk animasi kinetik dan tabel trek besar.
  - SvelteKit juga mendukung *server endpoints* opsional jika membutuhkan pola BFF untuk cookie.
- **Kekurangan:**
  - Ekosistem komponen kompleks (seperti *drag-and-drop* lintas panel dan virtual table) lebih kecil dibanding React.
  - Lebih sedikit developer/referensi dibanding React apabila proyek dikembangkan lebih lanjut oleh tim.

---

### Opsi 4 — React + Vite + Tauri v2 (Hybrid Web Desktop & Native Desktop)

Menggunakan fondasi frontend **Opsi 1 (React 19 + Vite + TypeScript)** yang berjalan di Web Browser **dan** dapat dikemas menjadi aplikasi desktop native (`.exe`, `.dmg`, `.AppImage`) menggunakan **Tauri v2** (berbasis Rust & OS WebView).

| Lapisan | Teknologi Pilihan | Peran Teknis |
| :--- | :--- | :--- |
| **Frontend Web** | **React 19 + Vite + TypeScript** (sama dengan Opsi 1) | Berjalan penuh sebagai Web App di browser modern. |
| **Desktop Wrapper** | **Tauri v2** (opsional/Fase 2) + **PWA Manifest** | Membungkus aplikasi web menjadi executable desktop (~10–15 MB) dengan akses *System Tray*, *Global Hotkeys* (meski jendela diminimalkan), dan *OS Keyring* (`tauri-plugin-stronghold`). |

- **Kelebihan:**
  - Satu basis kode menghasilkan **Web App** sekaligus **Native Desktop App** yang sangat ringan (jauh lebih kecil dari Electron yang ~150+ MB).
  - Mengatasi keterbatasan browser terkait pintasan keyboard global saat jendela tidak fokus.
- **Kekurangan:**
  - Membutuhkan instalasi toolchain **Rust & Cargo** serta WebView2 SDK untuk melakukan build native desktop.
  - Menambah kompleksitas pengujian lintas environment (Web vs Tauri API).

---

## 3. Matriks Perbandingan & Skor Pembobotan

Skala penilaian `1` (kurang) hingga `5` (sangat baik).

| Kriteria | Bobot | Opsi 1: React + Vite | Opsi 2: Next.js + BFF | Opsi 3: SvelteKit | Opsi 4: React + Tauri v2 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Performa 60 FPS & Audio Continuity** | 20% | 5 (1.00) | 4 (0.80) | 5 (1.00) | 5 (1.00) |
| **Keamanan Auth Web** | 15% | 4 (0.60) | 5 (0.75) | 4 (0.60) | 5 (0.75) |
| **Ekosistem UI Desktop (DnD, Virtual, A11y)** | 20% | 5 (1.00) | 5 (1.00) | 3 (0.60) | 5 (1.00) |
| **Fleksibilitas Design System Persona** | 15% | 5 (0.75) | 5 (0.75) | 5 (0.75) | 5 (0.75) |
| **Keselarasan Kontrak NestJS (TS)** | 10% | 5 (0.50) | 5 (0.50) | 5 (0.50) | 5 (0.50) |
| **Jalur Ekspansi (PWA / Desktop)** | 10% | 4 (0.40) | 3 (0.30) | 4 (0.40) | 5 (0.50) |
| **Kecepatan Setup & Kompleksitas Rendah** | 10% | 5 (0.50) | 3 (0.30) | 4 (0.40) | 3 (0.30) |
| **Total Skor Terbobot (Maks 5.00)** | **100%** | **4.75** | **4.40** | **4.25** | **4.80\*** |

*\*Catatan Opsi 4: Skor tertinggi pada kapabilitas produk akhir, namun membutuhkan toolchain Rust tambahan sejak awal.*

---

## 4. Rekomendasi Akhir

1. **Pilihan Utama untuk Memulai Implementasi Web Desktop: Opsi 1 (React 19 + TypeScript + Vite + TanStack Router/Query + Zustand + Tailwind CSS v4 + Motion).**
   - Memberikan keseimbangan terbaik antara kecepatan pengembangan, stabilitas pemutar audio persisten, kelengkapan library desktop (`@dnd-kit`, `@tanstack/react-virtual`, Radix UI), dan kemudahan berbagi tipe TypeScript dengan backend NestJS.
   - Tambahkan **Web App Manifest (PWA)** agar pengguna desktop dapat menginstal VOKTRA-Desktop sebagai jendela aplikasi mandiri dari Chrome/Edge.
2. **Jalur Evolusi ke Native Desktop (Opsional Fase 2 — Opsi 4):** Karena Opsi 1 menggunakan React + Vite statis, proyek dapat dibungkus dengan **Tauri v2** di kemudian hari tanpa merombak arsitektur UI.
3. **Jika Keamanan Cookie BFF Menjadi Syarat Mutlak Tanpa Mengubah Backend NestJS:** Pilih **Opsi 2 (Next.js App Router)**.
