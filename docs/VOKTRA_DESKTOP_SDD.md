# Software Design Document (SDD) — VOKTRA-Desktop

**Standar Acuan:** Adaptasi IEEE Std 1016-2009  
**Versi Dokumen:** 1.1  
**Tanggal:** 22 Desember 2026  
**Produk:** **VOKTRA-Desktop**: *"Stream Beyond the Signal."* (Web Desktop Client)  
**Arsitektur Referensi:** React 19 + TypeScript + Vite 6 + TanStack Router/Query + Zustand + Tailwind CSS v4 *(lihat catatan adaptasi Opsi 2/3/4 pada [TECH_STACK_OPTIONS.md](TECH_STACK_OPTIONS.md))*  
**Dokumen Terkait:** [DESIGN.md](../DESIGN.md) | [SRS VOKTRA-Desktop](VOKTRA_DESKTOP_SRS.md) | [Analisa Transformasi](ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md) | [Pilihan Tech Stack](TECH_STACK_OPTIONS.md)  

---

## Riwayat Revisi Dokumen

**Tabel 0.1 — Riwayat Revisi Dokumen SDD VOKTRA-Desktop**

| Versi | Tanggal | Penulis | Ringkasan Perubahan |
| :--- | :--- | :--- | :--- |
| 1.0 | 17 Desember 2026 | Tim VOKTRA | Rilis awal SDD VOKTRA-Desktop: Arsitektur 3-Tier Web Desktop, `ADR-W01`–`ADR-W08`, 3-Pane App Shell, Web Audio Engine + MediaSession + BroadcastChannel, konfigurasi CORS R2/API, Design System CSS Persona, serta Test Plan `TC-W01`–`TC-W16`. |
| 1.1 | 22 Desember 2026 | Tim VOKTRA | Menyelaraskan `ADR-W05`, struktur direktori, mockup 3-pane, token CSS, verifikasi WCAG, layar auth, `TC-W07`, `TC-W12`, dan `TC-W13` ke spesifikasi alpha Spotify di [DESIGN.md](../DESIGN.md). |

---

## 1. Arsitektur Sistem & Keputusan Desain

### 1.1 Arsitektur Sistem 3-Tier VOKTRA-Desktop
VOKTRA-Desktop berbagi **Tier 2 (Backend REST API `/api/v1`)** dan **Tier 3 (PostgreSQL + Cloudflare R2 CDN)** dengan aplikasi VOKTRA Mobile, sementara **Tier 1 (Web Desktop Client)** berjalan sebagai aplikasi web modern di browser desktop.

```mermaid
flowchart LR
    subgraph T1["Tier 1: Web Desktop Client (Browser)"]
        UI["3-Pane Desktop UI<br/>(React 19 + Tailwind v4)"]
        TQ["Server Cache<br/>(TanStack Query v5)"]
        ZS["Audio & UI Store<br/>(Zustand)"]
        AE["VoktraWebAudioEngine<br/>(HTML5 Audio + Web Audio API)"]
        OS["Browser APIs<br/>(MediaSession + BroadcastChannel)"]
        UI <--> TQ
        UI <--> ZS
        ZS <--> AE
        AE <--> OS
    end

    subgraph T2["Tier 2: Application & API Layer (Shared)"]
        API["NestJS REST API (/api/v1)<br/>Auth, Catalog, Playlist, Play Log<br/>+ CORS Policy + Signed URL Signer"]
    end

    subgraph T3["Tier 3: Data & Media Storage (Shared)"]
        PG[("PostgreSQL 15+<br/>(9 Tabel + pg_trgm)")]
        R2["Cloudflare R2 + CDN<br/>(HTTP Range 206 + CORS Headers)"]
    end

    TQ -- "HTTPS JSON (ApiResponse<T>)" --> API
    AE -- "HTTPS Audio Stream (206 Partial Content)" --> R2
    API <--> PG
    API -. "Generate Signed URL (4 Jam)" .-> R2
```

*Gambar 1.1 — Diagram Arsitektur Sistem 3-Tier VOKTRA-Desktop.*

### 1.2 Architecture Decision Records (ADR)

**Tabel 1.1 — Architecture Decision Records (ADR) VOKTRA-Desktop**

| ID | Keputusan Desain | Pilihan Ditetapkan | Rasional & Kebijakan Teknis |
| :--- | :--- | :--- | :--- |
| **ADR-W01** | Stack Frontend Referensi | **React 19 + TypeScript + Vite + TanStack Router/Query + Zustand + Tailwind v4** | Memisahkan state audio berfrekuensi tinggi (Zustand) dari cache server (TanStack Query), ekosistem desktop matang (`@dnd-kit`, `@tanstack/react-virtual`, Radix UI), serta berbagi tipe DTO langsung dengan backend NestJS. *(Opsi Next.js BFF, SvelteKit, dan Tauri v2 terdokumentasi di `TECH_STACK_OPTIONS.md`).* |
| **ADR-W02** | Strategi Keamanan Token Web | **`access_token` di Memori RAM** + **`refresh_token` di `HttpOnly` Cookie** (atau `sessionStorage` pada mode *Direct SPA* tanpa BFF) | Browser rentan XSS jika menyimpan token di `localStorage`. `access_token` disimpan di closure/memori JS; saat halaman di-refresh, `POST /auth/refresh` memulihkan sesi secara transparan. |
| **ADR-W03** | Arsitektur Audio & Visualizer | **HTML5 `HTMLAudioElement` (`crossOrigin="anonymous"`)** + **Web Audio API (`AnalyserNode`)** | Memanfaatkan dekoding streaming progresif bawaan browser (*HTTP Range `206`*) sekaligus mengekstrak data FFT untuk visualizer spektrum Canvas 2D `60 FPS`. Wajib disertai header CORS di Cloudflare R2 agar buffer tidak bernilai nol. |
| **ADR-W04** | Pemulihan Signed URL Kedaluwarsa | **Signed URL 4 Jam (`14400s`)** + Auto-Refresh `GET /tracks/{id}` pada error `403`/media error | Konsisten dengan `ADR-03` mobile: bila tab dijeda melewati `audio_url_expires_at`, engine mengambil URL baru sebelum melanjutkan `currentTime` terakhir. |
| **ADR-W05** | Strategi Tipografi Web | **Local/System Fallback Stack (`SpotifyMixUI`)** tanpa CDN font pemblokir render | Menggunakan stack `SpotifyMixUI, CircularSp-*, "Helvetica Neue", helvetica, arial, ...` dari [DESIGN.md](../DESIGN.md); `<head>` bebas request Google Fonts eksternal sehingga render awal tidak terblokir (`NFR-06`). |
| **ADR-W06** | Pemisahan State & Virtualisasi | **Zustand** (Audio/Player/Theme) + **TanStack Query** (API) + **`@tanstack/react-virtual`** | Mencegah *re-render* seluruh daftar lagu saat *progress bar* bergerak setiap 100 ms dan menjaga `60 FPS` pada tabel berisi ratusan/ribuan trek. |
| **ADR-W07** | Koordinasi Multi-Tab Browser | **`BroadcastChannel('voktra_sync')`** | Memastikan hanya 1 tab yang memutar audio dalam satu waktu (*single active playback*) dan menyinkronkan perubahan `accent_theme` serta status `is_liked` antar tab. |
| **ADR-W08** | Mode Demo / Mock Lokal | **Repository Pattern (`Mock*` vs `Remote*`)** dikendalikan `VITE_USE_MOCK_API` / `VITE_API_BASE_URL` | Selaras dengan `app_config.dart` & `demo_catalog.dart` di mobile; seluruh alur UI, antrean, like, dan playlist tetap dapat diuji tanpa backend aktif (`FR-21`). |

### 1.3 Struktur Direktori Frontend (Feature-First Architecture)

```text
src/
├── core/
│   ├── audio/
│   │   ├── voktraAudioEngine.ts    # Singleton HTMLAudioElement + Web Audio AnalyserNode
│   │   ├── mediaSessionBridge.ts   # Integrasi W3C navigator.mediaSession (SMTC/MPRIS)
│   │   └── audioStore.ts           # Zustand store: queue, 3s prev rule, 30s tracker, 403 recovery
│   ├── config/
│   │   └── env.ts                  # Validasi VITE_API_BASE_URL & VITE_USE_MOCK_API
│   ├── data/
│   │   └── demoCatalog.ts          # Dataset demo lokal (paritas demo_catalog.dart)
│   ├── network/
│   │   ├── httpClient.ts           # Axios/Ky + AuthInterceptor (single-flight 401 refresh lock)
│   │   ├── apiEndpoints.ts         # Konstanta endpoint /api/v1 (24 operasi)
│   │   └── apiTypes.ts             # Wrapper ApiResponse<T>, ApiError, & shared DTO
│   ├── storage/
│   │   ├── tokenManager.ts         # In-memory access_token + refresh strategy
│   │   ├── localPrefs.ts           # localStorage: accent_theme, volume, is_muted, sidebar
│   │   └── pendingPlayQueue.ts     # Retry queue POST /play idempoten (maks 24 jam)
│   ├── sync/
│   │   └── tabSyncChannel.ts       # BroadcastChannel: single playback, theme, like sync
│   └── theme/
│       ├── themeStrategies.ts      # ThemeRegistry (5 tema WCAG) + resolveReadableOnDark
│       ├── tokens.css              # CSS Variables spesifikasi alpha Spotify (DESIGN.md)
│       └── uiPrimitives.tsx        # StatusPill, SurfaceCard, ArtworkFrame, SectionHeader, StatusBanner
├── features/
│   ├── auth/                       # Login, Register, AuthGuard
│   ├── home/                       # Home Feed (Trending, New Releases, Recent Signals)
│   ├── search/                     # Quick Search (Ctrl+K), Debounced Search, Genre & Type Filter
│   ├── catalog/                    # Artist Detail & Album Detail Pages
│   ├── player/                     # Persistent Player Bar, Theater Visualizer, Queue Panel
│   └── library/                    # Liked Tracks, Playlist List, Playlist Detail (DnD), Profile
├── app/
│   ├── router.tsx                  # TanStack Router: Auth routes + 3-Pane Shell Layout
│   └── App.tsx                     # QueryClientProvider + Global Keyboard Shortcuts
└── main.tsx                        # Entry point + Mount
```

### 1.4 Siklus Hidup `VoktraWebAudioEngine`
1. **Singleton di Luar Siklus React:** `voktraAudioEngine` diinstansiasi sekali pada level modul. Perpindahan rute (`/home` → `/albums/:id` → `/playlists/:id`) tidak pernah memutus pemutaran audio.
2. **Penanganan Browser Autoplay Policy:** `AudioContext` dibuat dalam status *suspended* dan hanya memanggil `audioContext.resume()` di dalam *event handler* interaksi pengguna (*click* atau *keypress*).
3. **Aturan Tombol Previous (`FR-07`):** Jika `audio.currentTime > 3`, `previous()` memanggil `seek(0)`; jika `<= 3`, berpindah ke trek sebelumnya di antrean.
4. **Akumulator Riwayat Putar 30 Detik (`FR-13`):** Stopwatch internal hanya bertambah saat event `playing` aktif (kebal terhadap *seek*). Ketika akumulasi menyentuh `>= 30.000 ms` (`hasReportedPlay === false`), engine membuat `client_play_id` (UUID v4) dan memicu `POST /api/v1/tracks/{id}/play` tepat 1 kali.
5. **Pemulihan Signed URL (`403`):** Jika `HTMLAudioElement` memicu error jaringan/media dan `Date.now() >= expiresAt` (atau server mengembalikan `403`), engine memanggil `GET /api/v1/tracks/{id}`, memperbarui `src`, melakukan *seek* ke posisi terakhir, dan melanjutkan putar.

---

## 2. Integrasi Basis Data, Kontrak REST API & Kebutuhan CORS

### 2.1 Keselarasan Basis Data & 24 Operasi REST API
VOKTRA-Desktop menggunakan **100% skema 9 tabel PostgreSQL** (`users`, `refresh_tokens`, `artists`, `albums`, `tracks`, `playlists`, `playlist_tracks`, `user_liked_tracks`, `play_history`) dan **24 operasi endpoint `/api/v1`** yang terdokumentasi di `VOKTRA/docs/API_CONTRACT.md` dan `VOKTRA/docs/DATABASE_SCHEMA.sql`.

Ringkasan amplop JSON seragam:
- **Sukses Tunggal:** `{ "success": true, "data": T, "meta": null, "error": null }`
- **Sukses Paginasi:** `{ "success": true, "data": T[], "meta": { "page", "limit", "total" }, "error": null }`
- **Error:** `{ "success": false, "data": null, "meta": null, "error": { "code", "message", "details" } }`

### 2.2 Konfigurasi CORS Wajib (Backend NestJS & Cloudflare R2)
Karena VOKTRA-Desktop berjalan pada origin browser (mis. `https://app.voktra.app` atau `http://localhost:5173`), infrastruktur bersama wajib mengaktifkan konfigurasi berikut:

1. **CORS Backend NestJS:**
   - `Access-Control-Allow-Origin`: Daftar origin frontend yang diizinkan (bukan `*` jika memakai `Credentials: true`).
   - `Access-Control-Allow-Methods`: `GET, POST, PATCH, DELETE, OPTIONS`
   - `Access-Control-Allow-Headers`: `Content-Type, Authorization`
   - `Access-Control-Allow-Credentials`: `true` (diperlukan bila `refresh_token` dikirim via `HttpOnly` Cookie).
2. **CORS Cloudflare R2 CDN (Wajib untuk Web Audio API Visualizer & Seeking):**
   ```json
   [
     {
       "AllowedOrigins": ["https://app.voktra.app", "http://localhost:5173"],
       "AllowedMethods": ["GET", "HEAD"],
       "AllowedHeaders": ["Range", "Origin", "Accept"],
       "ExposeHeaders": ["Content-Range", "Accept-Ranges", "Content-Length", "ETag"],
       "MaxAgeSeconds": 86400
     }
   ]
   ```

### 2.3 Peta Penyimpanan Sisi Klien Browser

**Tabel 2.1 — Kebijakan Penyimpanan Data di Browser VOKTRA-Desktop**

| Jenis Data | Lokasi Penyimpanan | Alasan Keamanan & Teknis |
| :--- | :--- | :--- |
| `access_token` | **Memori RAM** (variabel JS) | Tidak dapat dibaca oleh skrip persisten jika tab ditutup; aman dari ekstraksi `localStorage`. |
| `refresh_token` | **`HttpOnly` Cookie** (via BFF/Backend) atau `sessionStorage` | Mencegah pencurian token jangka panjang oleh skrip XSS pihak ketiga. |
| `accent_theme` | `localStorage` (`voktra_theme`) | Mencegah kedipan tema (*theme flash*) saat halaman pertama kali dimuat sebelum `GET /me` selesai. |
| `volume`, `is_muted`, `sidebar_collapsed` | `localStorage` | Mempertahankan preferensi ergonomi desktop pengguna antar sesi browser. |
| `PendingPlayQueue` | `localStorage` | Menyimpan log putar `>= 30s` yang gagal terkirim saat offline (maks usia `24 jam`, berisi `track_id` & `client_play_id` non-sensitif). |

---

## 3. Perancangan Antarmuka Desktop (UI/UX) & Design System

### 3.1 Tata Letak 3-Pane Persistent App Shell
Seluruh rute terautentikasi (`/home`, `/search`, `/artists/:id`, `/albums/:id`, `/library/*`) dirender di dalam kerangka 3-Pane Desktop:

```text
+-----------------------------------------------------------------------------------+
| [VOKTRA-Desktop]  [MOCK MODE / AUDIUS LIVE]                     [Cari  Ctrl+K]    |
+-------------------+-------------------------------------------+-------------------+
| LEFT SIDEBAR      | CENTER FLUID VIEWPORT (1fr)               | RIGHT QUEUE PANEL |
| (240px / 72px)    |                                           | (320px, toggle Q) |
|                   |  [// TRENDING NOW]  [// NEW RELEASES]     |                   |
| > HOME            |  +--------+ +--------+ +--------+         | ACTIVE QUEUE      |
| > SEARCH          |  | Album  | | Album  | | Album  |         | [>] 01. Neon Vel..|
| > LIKED TRACKS    |  +--------+ +--------+ +--------+         |     02. Last Train|
|                   |                                           |     03. All-Out...|
| PLAYLISTS     [+] |  #   TITLE         ARTIST     DUR   ACT   |                   |
| - Synthwave Mix   |  01  Neon Velvet   Shibuya    03:34 [<3]  | (Drag to Reorder) |
| - Night Drive     |  02  Obsidian...   Shibuya    03:25 [ ]   |                   |
|   (Drop Target!)  |                                           |                   |
+-------------------+-------------------------------------------+-------------------+
| [COVER] Neon Velvet Overdrive | [|<] [PLAY] [>|] 01:42 ====[o]==== 03:34 | [VOL] [F]|
+-----------------------------------------------------------------------------------+
```

### 3.2 Token Warna CSS, Verifikasi Kontras WCAG 2.1 AA & Tipografi

**Tabel 3.1 — Token Warna CSS & Verifikasi Kontras Terukur (`NFR-03`)**

| Token CSS | HEX | Rasio Kontras & Aturan Wajib (Terverifikasi WCAG 2.x) |
| :--- | :--- | :--- |
| `--bg-base` | `#121212` | Kanvas utama aplikasi. Teks `#FFFFFF` (`18,73:1`), `#B3B3B3` (`8,93:1`), border kontrol `#7C7C7C` (`4,49:1`). |
| `--bg-surface` | `#000000` | Permukaan panel sidebar, header, dock pemutar, modal, dan kartu konten. Teks `#FFFFFF` (`21,00:1`), `#B3B3B3` (`10,02:1`), border `#7C7C7C` (`5,03:1`). |
| `--bg-elevated` | `#181818` | State hover lembut baris trek, tab, dan tombol aktif. Teks `#FFFFFF` (`17,76:1`), `#B3B3B3` (`8,47:1`). |
| `--border-subtle` | `#292929` | Garis pemisah struktural non-interaktif (`1,29:1` di `#121212`, `1,44:1` di `#000000`). |
| `--border-control` | `#7C7C7C` | Border kontrol interaktif (input, tombol outline, kartu auth/modal) dari nilai inset shadow; lulus non-teks `>= 3:1`. |
| `--text-primary` | `#FFFFFF` | Teks utama, judul, dan indikator aktif (dipetakan dari label `text-muted` yang terbalik di YAML sumber). |
| `--text-secondary` | `#B3B3B3` | Teks sekunder, artis, durasi, dan placeholder (dipetakan dari label `text` di YAML sumber). |
| `--voktra-accent` (default `blue`) | `#0000EE` | Khusus latar tombol CTA solid atau badge terisi dengan teks `--voktra-on-accent: #FFFFFF` (`9,40:1`). **Dilarang** dipakai langsung sebagai teks/ikon di `#121212` (`1,99:1`) atau `#000000` (`2,23:1`), dan **dilarang** memasang `#B3B3B3` di atas `#0000EE` (`4,48:1`). |
| `--voktra-accent-on-dark` | `#FFFFFF` (untuk `blue`) | Dihitung via `resolveReadableOnDark()` agar indeks trek aktif, ikon hati, status shuffle/repeat, garis nav aktif, slider, dan visualizer tetap memenuhi kontras di latar gelap. |

**Primitif CSS Spesifikasi Alpha Spotify ([DESIGN.md](../DESIGN.md)):**
- **Hierarki Radius:** `4px` (`--radius-sm`), `8px` (`--radius-md`), `50px` (`--radius-lg`), `500px` (`--radius-xl`), `9999px` (`--radius-pill`).
- **Shadow Inset:** `rgb(18, 18, 18) 0px 1px 0px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset` (`.voktra-card` dan `.voktra-elevated`); kontainer multi-panel dengan child opaque (`AuthLayout`, `QuickSearchModal`) memakai `border border-[#7C7C7C]` agar sisi kartu tetap utuh.
- **Permukaan Solid:** Nol penggunaan `backdrop-filter` / glassmorphism.
- **Spacing & Breakpoint:** Skala basis `4px` (`4, 8, 12, 16, 20, 24, 32, 36, 40, 48`); breakpoint `600px` (grid 2 kolom), `768px` (dock 3 kolom), `1024px` (3-pane desktop).
- **Motion:** `100ms` (fast), `220ms` (base), `500ms` (slow) dengan satu kurva `cubic-bezier(0.3, 0, 0, 1)`; dinonaktifkan otomatis di `@media (prefers-reduced-motion: reduce)`.

### 3.3 Spesifikasi 8 Layar & Panel Utama Desktop
1. **Auth Screen (`/login`, `/register`):** Tata letak *split-screen* berbingkai `#7C7C7C` (`#000000` branding pane vs `#121212` form pane) dengan CTA pill `#0000EE` / `#FFFFFF`, validasi form real-time (`username` 3–30, `email`, `password` 8–72), tanpa menampilkan shell pemutar.
2. **Left Navigation Sidebar:** Navigasi utama (`Home`, `Search`, `Liked Tracks`), tombol `Buat Playlist (+)`, serta daftar playlist pengguna yang sekaligus berfungsi sebagai *Drop Target* saat pengguna menyeret lagu.
3. **Home Feed (`/home`):** Hero *Trending Now*, grid horizontal/responsif *New Releases*, dan daftar *Recent Signals* (disembunyikan jika kosong).
4. **Search & Genre Screen (`/search`):** Fokus otomatis dengan `Ctrl+K` / `/`, *debounce* `400 ms`, chip genre interaktif, tab filter (`All`/`Tracks`/`Artists`/`Albums`), dan hasil terkelompok.
5. **Catalog Detail (`/artists/:id`, `/albums/:id`):** Header editorial miring resolusi tinggi, tombol *Play All*, dan *Track Data Table* tervirtualisasi dengan aksi klik-kanan.
6. **Liked Tracks & Playlist Detail (`/library/likes`, `/playlists/:id`):** Pengelolaan koleksi favorit dan isi playlist dengan *drag-and-drop* reorder (`@dnd-kit`), edit judul/deskripsi, serta hapus lagu tanpa memutus audio aktif.
7. **Right Dockable Queue Panel:** Panel kanan (toggle dengan `Q`) menampilkan *Now Playing* + *Up Next*, mendukung *drag-reorder* dan hapus item antrean.
8. **Bottom Persistent Player Bar & Theater Mode (`/player` overlay):** Bar `84px` berisi metadata lagu, kontrol `Prev / Play-Pause / Next / Shuffle / Repeat`, *Seek Bar* dengan pratinjau waktu, slider Volume + Mute, tombol *Like*, tombol Queue (`Q`), dan tombol ekspansi ke **Theater Mode** (`F`) yang menampilkan sampul miring besar serta visualizer spektrum Canvas 2D (`AnalyserNode`).

### 3.4 Peta Pintasan Keyboard Desktop (`FR-17`)

**Tabel 3.2 — Daftar Pintasan Keyboard Global VOKTRA-Desktop**

| Pintasan | Aksi Sistem | Catatan Kondisi |
| :--- | :--- | :--- |
| `Space` | Play / Pause audio aktif | Nonaktif saat fokus di `<input>` / `<textarea>`. |
| `Ctrl + K` atau `/` | Fokus ke kolom pencarian global | Membuka/memfokuskan input Search. |
| `ArrowLeft` / `ArrowRight` | Seek mundur / maju `5 detik` | Nonaktif saat fokus di kolom teks atau slider. |
| `Shift + N` / `Shift + P` | Trek berikutnya (*Next*) / sebelumnya (*Prev 3s rule*) | Aktif global di luar input teks. |
| `ArrowUp` / `ArrowDown` | Naikkan / turunkan volume `5%` | Saat Player Bar atau non-input aktif. |
| `M` | Toggle *Mute / Unmute* | Menyimpan level volume terakhir. |
| `L` | Toggle *Like / Unlike* lagu yang sedang diputar | Sinkron ke server & tab lain. |
| `Q` | Buka / tutup *Right Queue Panel* | — |
| `F` | Buka / tutup *Theater / Visualizer Mode* | `Esc` juga menutup Theater Mode. |
| `?` | Tampilkan modal *Keyboard Shortcuts Cheat Sheet* | — |

---

## 4. Alur Proses Kritis, Keamanan & Rencana Pengujian

### 4.1 Sequence Diagram: Streaming Audio, Visualizer & Sync 30 Detik

```mermaid
sequenceDiagram
    actor U as Listener (Desktop)
    participant UI as Track Table / UI
    participant E as VoktraWebAudioEngine
    participant CDN as Cloudflare R2 CDN
    participant API as Backend /api/v1

    U->>UI: Klik Lagu / Play All
    UI->>E: setQueue(tracks, index)
    E->>CDN: GET audio_url (Range: bytes=0-, crossOrigin=anonymous)
    CDN-->>E: 206 Partial Content + CORS Headers
    E->>E: AudioContext.resume() + AnalyserNode FFT
    E-->>U: Audio berputar (TTFA <= 1,5s) + Update MediaSession OS

    loop Saat playing == true (tiap frame)
        E->>E: Akumulasi playedMs (kebal seek)
    end

    Note over E: Saat playedMs >= 30.000 ms (sekali per sesi trek)
    E->>API: POST /api/v1/tracks/{id}/play (client_play_id: UUID)
    API-->>E: 200 OK { recorded: true, play_count }

    alt URL Expired (403 Forbidden)
        CDN-->>E: 403 Forbidden
        E->>API: GET /api/v1/tracks/{id}
        API-->>E: 200 OK (Signed URL baru)
        E->>CDN: Resume stream di currentTime terakhir
    end
```

### 4.2 Penanganan Kesalahan & Ketahanan Offline
- **Single-Flight `401` Refresh Lock:** Ketika beberapa *request* paralel menerima `401`, interceptor HTTP menahan permintaan lain dalam satu *Promise* `refreshPromise` tunggal agar `POST /auth/refresh` hanya dipanggil 1 kali.
- **Offline Banner & Retry:** Listener `window.addEventListener('offline'/'online')` memunculkan `StatusBanner` bernada warning (`#FBBF24` pada latar gelap semitransparan) agar tetap memenuhi kontras WCAG. Entri `POST /tracks/{id}/play` yang gagal masuk ke `PendingPlayQueue` saat mode sinkronisasi remote aktif.
- **Skip Aman `404`:** Jika berkas audio tidak ditemukan (`404`), engine menampilkan notifikasi singkat dan melompat otomatis ke trek berikutnya.

### 4.3 Rancangan Keamanan Web
- **Content Security Policy (CSP):** `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://cdn.voktra.app data:; media-src 'self' https://cdn.voktra.app; connect-src 'self' https://api.voktra.app https://cdn.voktra.app;`.
- **Sanitasi & XSS:** Seluruh rendering teks menggunakan mekanisme escaping bawaan framework (dilarang memakai `dangerouslySetInnerHTML` pada data user/katalog).
- **Rate Limiting & Token Rotation:** Ditegakkan di backend NestJS (`/auth/login`, `/auth/register`, `/tracks/{id}/play`, rotasi SHA-256 `refresh_tokens`).

### 4.4 Matriks Rencana Pengujian & Traceability (`TC-W01` s.d. `TC-W16`)

**Tabel 4.1 — Matriks Traceability & Rencana Pengujian VOKTRA-Desktop**

| ID Uji | Relasi Req. | Skenario Pengujian | Hasil yang Diharapkan |
| :--- | :--- | :--- | :--- |
| **TC-W01** | `FR-01`, `FR-02`, `NFR-04` | Autentikasi Web, Refresh Lock & Logout | Validasi input akurat; sesi bertahan saat reload tab; `401` paralel hanya memicu 1 refresh; `access_token` tidak ada di `localStorage`. |
| **TC-W02** | `FR-03`, `FR-04`, `FR-17` | Home Feed, `Ctrl+K` & Debounced Search | `Ctrl+K` memfokuskan input; pencarian terkirim 1x setelah ~400 ms; chip genre & filter tipe akurat. |
| **TC-W03** | `FR-06`, `FR-07`, `FR-16`, `NFR-01` | Streaming, Seek, Prev 3s Rule, Volume & Mute | `TTFA <= 1,5s`; Prev `>3s` ulang ke `00:00`, `<=3s` lagu sebelumnya; volume & mute persisten antar reload. |
| **TC-W04** | `FR-09`, `FR-19` | Persistent Player Bar, Theater Mode & OS Media Session | Audio tidak putus saat pindah rute; Theater Mode menampilkan visualizer `60 FPS`; tombol media keyboard/SMTC berfungsi. |
| **TC-W05** | `FR-11`, `FR-12`, `FR-18` | Like, Context Menu & Drag-and-Drop Playlist | Klik-kanan & drag lagu ke sidebar playlist berhasil; duplikat ditolak `409`; drag-reorder tersimpan ke DB. |
| **TC-W06** | `FR-13` | Akumulator Riwayat `>= 30s` & Idempotency | Seek melewati 30s tidak memicu `/play`; putar aktual `>= 30s` memicu tepat 1x dengan `client_play_id`. |
| **TC-W07** | `FR-14`, `NFR-02` | Pergantian Tema Aksen (5 Tema) | Pengalih tema di `/settings` mengubah token `--voktra-accent`, `--voktra-on-accent`, dan `--voktra-accent-on-dark` secara instan; seluruh tema memenuhi `>= 4,5:1`. |
| **TC-W08** | `NFR-05` | Offline, `403` URL Expiry, `404` & Autoplay Policy | Banner `"SIGNAL LOST"` tampil saat offline; `PendingPlayQueue` terkirim saat online; `403` refresh URL; reload tidak crash karena autoplay block. |
| **TC-W09** | `FR-05` | Detail Artis & Detail Album | Metadata, daftar trek, dan *Play All* berfungsi penuh. |
| **TC-W10** | `FR-08`, `FR-18` | Right Queue Panel & Reorder Antrean | Buka panel (`Q`), tambah/hapus/drag-reorder antrean tanpa memutus lagu aktif. |
| **TC-W11** | `FR-15`, `FR-14` | Profil Pengguna & Sinkronisasi Tema Server | Profil menampilkan `username` & `email` benar; tema tersinkron dengan `GET /me` saat login di browser baru. |
| **TC-W12** | `NFR-03`, `NFR-06` | Audit WCAG 2.1 AA, Keyboard Nav & Font Fallback | Kontras seluruh pasangan warna di `DESIGN.md` `>= 4,5:1` (non-teks `>= 3:1`); fokus `2px solid #FFFFFF` terlihat; `<head>` bebas request font eksternal pemblokir render. |
| **TC-W13** | `NFR-07`, `NFR-08` | Lintas Browser & Responsivitas Multi-Breakpoint | Lulus tanpa horizontal overflow (`scrollWidth === innerWidth`) pada `1440×900`, `1024×768`, `768×900`, `600×900`, dan `375×812`. |
| **TC-W14** | `FR-20` | Koordinasi Multi-Tab (`BroadcastChannel`) | Memutar lagu di Tab 2 otomatis menjeda Tab 1; ganti tema/like di Tab 1 langsung muncul di Tab 2. |
| **TC-W15** | `NFR-09`, `NFR-10` | Interoperabilitas API & Type Safety | `tsc --noEmit` & linter nol error; perubahan playlist/like di Web terlihat identik di VOKTRA Mobile. |
| **TC-W16** | `FR-21` | Mode Demo / Mock Lokal | Aplikasi berjalan utuh tanpa backend aktif dengan banner `"DEMO MODE"` dan katalog lokal. |

---

## Lampiran — Rencana Implementasi 4 Sprint VOKTRA-Desktop

| Sprint | Fokus Utama | Target Luaran (*Deliverables*) |
| :--- | :--- | :--- |
| **Sprint 1** | Fondasi Proyek, Theme & Auth | Setup proyek sesuai Tech Stack terpilih, konfigurasi `tokens.css` + font `.woff2`, 3-Pane App Shell, HTTP client + `401` refresh lock, Auth (`/login`, `/register`), & Mode Demo (`FR-01`, `FR-02`, `FR-21`). |
| **Sprint 2** | Eksplorasi, Search & Detail Katalog | Home Feed, Quick Search (`Ctrl+K`) + debounce + filter genre, halaman Detail Artis & Album, serta virtualisasi Track Data Table (`FR-03`–`FR-05`). |
| **Sprint 3** | Web Audio Engine, Player Bar & OS Integration | `VoktraWebAudioEngine`, Persistent Player Bar, Volume/Mute, Theater Mode + Canvas Visualizer `60 FPS`, Right Queue Panel, `MediaSession` API, `BroadcastChannel`, & Pintasan Keyboard (`FR-06`–`FR-10`, `FR-16`, `FR-17`, `FR-19`, `FR-20`). |
| **Sprint 4** | Pustaka, DnD, Ketahanan & QA Penuh | Liked Tracks, Playlist CRUD + Drag-and-Drop / Move Up-Down, pelacak 30s, pengalih 5 tema aksen di `/settings` (diselaraskan ke `DESIGN.md` pada Task 8), dan eksekusi `TC-W01` s.d. `TC-W16`. |
