# Product Requirements Document (PRD): VOKTRA-Desktop

**Produk:** **VOKTRA-Desktop** — *"Stream Beyond the Signal."*  
**Versi:** 1.0 (Source of Truth AI — Selaras SRS/SDD VOKTRA-Desktop v1.0 & Modul 5 IPL)  
**Dokumen Teknis:** [SRS](docs/VOKTRA_DESKTOP_SRS.md) · [SDD](docs/VOKTRA_DESKTOP_SDD.md) · [Analisa S.O.L.I.D.](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md)  

---

## 1. Core User Flows

1. **Onboarding & Autentikasi Web (`FR-01`, `FR-02`, `FR-21`):**
   - Pengguna membuka URL aplikasi, masuk menggunakan kredensial valid atau mendaftar (`username` 3–30 `[a-zA-Z0-9_]`, `email` <= 120, `password` 8–72 huruf+angka), atau menjalankan Mode Demo lokal (`VITE_USE_MOCK_API=true`).
   - Sesi bertahan saat *refresh* halaman; `401` ditangani dengan *single-flight refresh lock*.
2. **Eksplorasi & Quick Search (`FR-03`, `FR-04`, `FR-05`, `FR-17`):**
   - 3-Pane Desktop App Shell menampilkan *Home Feed* (*Trending*, *New Releases*, *Recent Signals*), navigasi *Left Sidebar*, serta pencarian cepat (`Ctrl+K` / `/`) *debounced* `350–500 ms` (min 2 karakter) dengan filter tipe & genre, serta halaman detail Artis & Album (*Play All*).
3. **Streaming Audio Persisten, Visualizer & OS Media Session (`FR-06`, `FR-07`, `FR-09`, `FR-16`, `FR-19`):**
   - Mengetuk lagu memutar audio via `HTMLAudioElement` (*HTTP Range 206*) pada *Bottom Persistent Player Bar*.
   - Tombol *Previous* mematuhi aturan `> 3 detik` (seek ke `00:00`) vs `<= 3 detik` (trek sebelumnya).
   - Mode *Theater* (`F`) menampilkan visualizer spektrum `60 FPS` (`Web Audio API AnalyserNode`).
   - Kontrol OS desktop (Windows SMTC / macOS / Linux MPRIS) tersinkron via `navigator.mediaSession`.
4. **Antrean, Drag-and-Drop Playlist & Riwayat 30 Detik (`FR-08`, `FR-11`–`FR-13`, `FR-18`):**
   - Pengguna mengelola antrean di *Right Queue Panel* (`Q`), menandai *Like*, membuka *Context Menu* klik-kanan, menyeret lagu ke playlist di sidebar atau melakukan *drag-reorder* (`@dnd-kit`), dan sistem mencatat riwayat putar idempoten (`client_play_id`) saat akumulasi dengar aktual `>= 30 detik`.
5. **Tema Kinetik & Multi-Tab Sync (`FR-14`, `FR-20`):**
   - Pengalih tema **Electric Cyan (`#00E5FF`) ↔ Rebel Crimson (`#FF1E38`)** berlaku seketika, tersimpan di profil server & `localStorage`, serta disinkronkan antar-tab bersama *Single Active Playback* melalui `BroadcastChannel`.

---

## 2. Data Model & Schema

Seluruh model klien TypeScript mencerminkan 9 tabel PostgreSQL dan 24 operasi REST API `/api/v1`:
- **`UserSummary`:** `{ id: UUID, username, email, avatar_url?, accent_theme: 'cyan' | 'crimson' }`
- **`ArtistSummary`:** `{ id: UUID, name, bio?, image_url? }`
- **`AlbumSummary`:** `{ id: UUID, title, cover_url?, release_year?, release_date, artist }`
- **`TrackItem`:** `{ id: UUID, title, genre?, duration_ms (> 0), audio_url, audio_url_expires_at, cover_url?, play_count, is_liked, artist, album }`
- **`PlaylistSummary` & `PlaylistDetail`:** `{ id: UUID, title (1..100), description? (<=500), cover_url?, track_count, created_at, tracks?: PlaylistTrackItem[] }` (tanpa duplikasi `track_id` dalam satu playlist)
- **`PendingPlayItem`:** `{ track_id: UUID, client_play_id: UUID, played_ms (>= 30000), played_at: ISO8601 }`

---

## 3. Tech Stack & Constraints

### Tech Stack Disetujui (Opsi 1)
- **Core:** React 19 + TypeScript (`strict: true`) + Vite 6
- **Routing & State:** TanStack Router + TanStack Query v5 + Zustand
- **Styling & Motion:** Tailwind CSS v4 + CSS Variables + Motion (`easeOutExpo`)
- **UI & Audio Desktop:** HTML5 Audio + Web Audio API (`AnalyserNode`) + `navigator.mediaSession` + `BroadcastChannel` + Radix UI + `@dnd-kit` + `@tanstack/react-virtual` + Lucide Icons
- **Testing:** Vitest + React Testing Library + Playwright

### Larangan Keras (Anti-Patterns)
1. **Pelanggaran S.O.L.I.D.:** Dilarang menaruh logika bisnis, validasi, atau pemanggilan HTTP di dalam komponen View React (wajib patuh **SRP** & **MVC/Clean Architecture**). Dilarang memakai `if/else` atau `instanceof` bertingkat untuk perilaku yang bervariasi seperti mode Repeat atau Tema (wajib patuh **OCP** & **LSP** via polimorfisme/registry). Dilarang memaksa modul bergantung pada interface gemuk (**ISP**) atau implementasi konkret (**DIP**).
2. **Keamanan & Secrets:** Dilarang keras menaruh API key, token, atau kredensial di dalam kode sumber (wajib via `.env` yang dilindungi `.gitignore`). Dilarang menyimpan `access_token` di `localStorage`.
3. **Design System & WCAG 2.1 AA (`NFR-03`):** Dilarang menggunakan sudut membulat (`border-radius > 0`). Dilarang memasang teks `#FFFFFF` di atas `#00E5FF`, `#FF1E38`, atau `#FFE600` (wajib gunakan `#0A0B0F` dengan rasio kontras `>= 4,5:1`).
4. **Komentar Kode:** Dilarang menulis *noise comments* atau *journal comments*.

---

## 4. Acceptance Criteria

- **Type Safety & Build:** `npx tsc --noEmit` dan `npm run build` lulus tanpa error/warning.
- **Test Coverage:** Seluruh unit test Vitest pada domain validators, strategi S.O.L.I.D., dan rasio kontras WCAG lulus 100%, serta skenario E2E `TC-W01`–`TC-W16` terverifikasi pada fase rilis.
- **Performa & Audio:** `TTFA <= 1,5 detik`, UI `60 FPS` (`< 16,6 ms/frame`), aturan Prev 3 detik dan akumulator riwayat 30 detik akurat, `403` Signed URL recovery & offline banner `"SIGNAL LOST"` berjalan tanpa crash.
