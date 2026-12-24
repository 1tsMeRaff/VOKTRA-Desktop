# Rencana Eksekusi Bertahap — VOKTRA-Desktop (`todo.md`)

Daftar tugas *vertical slicing* sesuai metodologi **Disciplined Vibe Coding (Modul 5 IPL)** dan [PRD.md](PRD.md).  
Setiap Task dikerjakan menggunakan siklus: **Explore → Plan → Implement → Verify → Commit** pada branch fitur Git terpisah.

---

## Fase 0 — Dokumentasi, Context Priming & Disiplin Git (`main`)
- [x] Susun analisa Mobile → Web Desktop ([docs/ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md](docs/ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md)) dan pilihan Tech Stack ([docs/TECH_STACK_OPTIONS.md](docs/TECH_STACK_OPTIONS.md)).
- [x] Susun SRS (`FR-01`–`FR-21`, `NFR-01`–`NFR-10`) & SDD (`ADR-W01`–`ADR-W08`, `TC-W01`–`TC-W16`).
- [x] Susun analisa Modul 5 IPL & cetak biru S.O.L.I.D. ([docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md)).
- [x] Buat `PRD.md`, `todo.md`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`, dan `.env.example`.
- [x] Inisialisasi repositori Git pada branch `main` dengan commit awal yang bersih.

---

## Task 1 — Scaffolding Opsi 1 & Fondasi S.O.L.I.D. + Defensive Programming (`feat/core-foundation-solid`)
- [x] Inisialisasi proyek React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4 + Vitest (`package.json`, `tsconfig.json`, `vite.config.ts`).
- [x] Implementasikan `src/core/domain/errors.ts` & `validators.ts` dengan *guard clauses* (*SRP & Defensive Programming*).
- [x] Implementasikan kontrak antarmuka tersegregasi di `src/core/contracts/` (*ISP & DIP*): `audio.contracts.ts`, `theme.contracts.ts`, `auth.contracts.ts`.
- [x] Implementasikan strategi polimorfik di `src/core/audio/repeatStrategies.ts` & `src/core/theme/themeStrategies.ts` beserta verifikasi kontras WCAG 2.1 AA (*OCP & LSP*).
- [x] Implementasikan `src/core/config/env.ts`, `src/core/di/container.ts`, `tokens.css`, dan *View* awal `App.tsx`.
- [x] Tulis & jalankan unit test Vitest (`src/core/__tests__/solidFoundation.test.ts`), verifikasi `tsc --noEmit` & `npm run build`, lalu commit.

---

## Task 2 — Networking, Token Security & Modul Auth (`feat/networking-auth-core`)
- [x] Implementasikan `httpClient.ts` dengan *single-flight `401` refresh lock* dan amplop `ApiResponse<T>`.
- [x] Implementasikan `MockAuthRepository` & `RemoteAuthRepository` (*LSP & DIP*).
- [x] Bangun UI `/login` & `/register` dengan validasi real-time (`FR-01`, `FR-02`, `FR-21`). *(Tema awal kemudian diselaraskan ke `DESIGN.md` pada Task 8.)*

---

## Task 3 — 3-Pane Persistent App Shell & Home Feed (`feat/app-shell-home`)
- [x] Bangun 3-Pane Desktop App Shell (Left Sidebar, Center Viewport, Right Drawer slot, Bottom Player Bar slot).
- [x] Implementasikan komponen primitif UI (`StatusPill`, `SurfaceCard`, `ArtworkFrame`, `StatusBanner`).
- [x] Implementasikan `MockHomeRepository` & `RemoteHomeRepository` serta halaman Home Feed (`FR-03`).

---

## Task 4 — Quick Search (`Ctrl+K`) & Detail Katalog (`feat/search-catalog`)
- [x] Implementasikan Search *debounced* `400 ms` + filter genre & tipe (`FR-04`, `FR-17`).
- [x] Implementasikan halaman Detail Artis & Detail Album + *Virtualized Track Data Table* (`FR-05`).

---

## Task 5 — Web Audio Engine, Theater Visualizer & OS Media Session (`feat/web-audio-engine`)
- [x] Implementasikan `VoktraWebAudioEngine` (`HTMLAudioElement` + `AnalyserNode`, 3s Prev rule, `403` URL recovery, Volume/Mute).
- [x] Integrasikan `navigator.mediaSession` (`FR-19`) dan `BroadcastChannel` multi-tab sync (`FR-20`).
- [x] Bangun *Persistent Player Bar*, *Theater Visualizer Mode*, dan *Right Queue Panel* (`FR-06`–`FR-09`, `FR-16`).

---

## Task 6 — Pustaka Favorit, Playlist Drag-and-Drop & Play Tracker 30s (`feat/library-playlists-dnd`)
- [x] Implementasikan Liked Tracks, Playlist CRUD, `@dnd-kit` reorder & drag-to-sidebar, serta *Context Menu* klik-kanan (`FR-11`, `FR-12`, `FR-18`).
- [x] Implementasikan akumulator putar aktual `>= 30s` + `PendingPlayQueue` idempoten (`FR-13`) dan pengalih tema tersinkron server (`FR-14`, `FR-15`).

---

## Task 7 — Audit Keamanan, Aksesibilitas & QA Akhir (`feat/qa-security-audit`)
- [x] Lakukan audit CSP, XSS, WCAG 2.1 AA, dan performa UI.
- [x] Jalankan seluruh pengujian `TC-W01` s.d. `TC-W16`.

---

## Task 8 — Redesign Spesifikasi Alpha Spotify, `DESIGN.md` & Penyelarasan Dokumentasi (`feat/redesign-spotify-design-system`)
- [x] Tulis [DESIGN.md](DESIGN.md) dari spesifikasi alpha Spotify dengan verifikasi matematis kontras WCAG 2.x dan aturan `antislop` (mode `DURING`).
- [x] Perbarui `tokens.css`, `theme.contracts.ts`, `themeStrategies.ts` (`SpotifyBlueTheme` default `#0000EE` / `#FFFFFF` + `resolveReadableOnDark`), `uiPrimitives.tsx`, dan hapus Google Fonts pemblokir render di `index.html`.
- [x] Redesign persistent 3-pane shell (`AppShellLayout`, `LeftSidebar`, `RightContextPane`, `BottomPlayerDock`) dan seluruh halaman/modal ke palet `#121212` / `#000000` / `#292929` / `#7C7C7C` / `#FFFFFF` / `#B3B3B3` / `#0000EE` tanpa glassmorphism.
- [x] Verifikasi `npm run typecheck`, `npm test`, `npm run build`, serta uji visual & klik Playwright pada `1440px`, `768px`, `600px`, dan `375px` (`overflowX: false`, tombol `>= 44x44px`).
- [x] Selaraskan `AGENTS.md`, `CLAUDE.md`, `README.md`, `PRD.md`, `todo.md`, `docs/VOKTRA_DESKTOP_SRS.md`, `docs/VOKTRA_DESKTOP_SDD.md`, `docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md`, `docs/VPS_DEPLOYMENT.md`, dan catatan arsip di `docs/QA_SECURITY_A11Y_AUDIT_REPORT.md`.
