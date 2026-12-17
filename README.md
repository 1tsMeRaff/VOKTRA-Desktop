# VOKTRA-Desktop

> *"Stream Beyond the Signal."*

Aplikasi pemutar musik *online streaming* versi **Web Desktop** dalam ekosistem **VOKTRA**, dirancang untuk berbagi backend REST API (`/api/v1`) dan penyimpanan media yang sama dengan aplikasi mobile [VOKTRA](../VOKTRA/README.md), dengan tata letak **3-Pane Persistent Desktop App Shell** dan sistem antarmuka **High-Contrast Kinetic Pop** yang terinspirasi dari seri gim *Persona*.

---

## Fitur Utama (Task 1 – Task 7 Selesai)

- **Fondasi S.O.L.I.D. & Keamanan Token:** *Single-flight* `401` refresh lock, penyimpanan `access_token` murni di memori RAM (`InMemoryTokenStore`), validasi input domain, serta dukungan Mode Demo lokal (`VITE_USE_MOCK_API=true`).
- **3-Pane Persistent App Shell:** `LeftSidebar` (collapsible), Center Viewport (`<Outlet />`), `RightContextPane` (Track Inspector + Active Queue interaktif), dan `BottomPlayerDock` yang tetap persisten lintas rute.
- **Eksplorasi, Quick Search (`Ctrl+K`) & Detail Katalog:** Command Palette keyboard-accessible dengan debounce & `AbortSignal`, halaman `/explore` dengan filter kategori, serta detail `/albums/$albumId`, `/artists/$artistId`, dan `/playlists/$playlistId`.
- **Web Audio Engine, Theater Visualizer & OS Media Session:** `WebAudioEngine` (`HTMLAudioElement` + `AnalyserNode` + `GainNode`) & `MockAudioEngine`, overlay `<canvas>` spektrum (`F` / `Esc`), aturan *Previous* 3 detik, pintasan keyboard global (`Space`, `M`, `F`, `Ctrl+K`), dan sinkronisasi multi-tab (`BroadcastChannel`).
- **Library Vault, Optimistic Like & Playlist DnD:** Halaman `/library` (`Liked Tracks` & `My Playlists`), *optimistic update* + *automatic rollback*, Playlist CRUD, reorder via Drag-and-Drop maupun tombol Move Up/Down, serta pelacak putar `>= 30s` anti-seek-cheat (`PlayTracker`).
- **Settings, Resilience & Audit QA:** Halaman `/settings` (theme switcher `Electric Cyan` / `Rebel Crimson` terverifikasi WCAG 2.1 AA, daftar pintasan, status sesi), `AppErrorBoundary`, dan `Skip to main content`.

---

## Peta Dokumentasi & Audit

| Dokumen | Peran | Tautan |
| :--- | :--- | :--- |
| **Product Requirements (PRD)** | *Source of Truth* AI: Core Flows, Data Model, Tech Stack & Anti-Patterns | [PRD.md](PRD.md) |
| **Daftar Tugas (`todo.md`)** | Peta eksekusi *vertical slicing* bertahap (Fase 0 – Task 7) | [todo.md](todo.md) |
| **Panduan Agen (`AGENTS.md` / `CLAUDE.md`)** | *Context Priming*: aturan S.O.L.I.D., MVC/Clean Architecture, Clean Code, & WCAG | [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |
| **Laporan QA, Keamanan & A11y** | Hasil audit keamanan, WCAG 2.1 AA, matriks `TC-W01`–`TC-W16`, & ukuran bundle | [docs/QA_SECURITY_A11Y_AUDIT_REPORT.md](docs/QA_SECURITY_A11Y_AUDIT_REPORT.md) |
| **SRS VOKTRA-Desktop (IEEE 830, v1.0)** | Spesifikasi kebutuhan fungsional (`FR-01`–`FR-21`), Use Case, & NFR (`NFR-01`–`NFR-10`) | [docs/VOKTRA_DESKTOP_SRS.md](docs/VOKTRA_DESKTOP_SRS.md) |
| **SDD VOKTRA-Desktop (IEEE 1016, v1.0)** | Arsitektur 3-Tier, `ADR-W01`–`ADR-W08`, 3-Pane UI, CORS, & Test Plan (`TC-W01`–`TC-W16`) | [docs/VOKTRA_DESKTOP_SDD.md](docs/VOKTRA_DESKTOP_SDD.md) |

---

## Setup & Perintah Verifikasi

```powershell
# 1. Salin konfigurasi environment lokal (opsional; default otomatis Mode Demo)
Copy-Item .env.example .env.local

# 2. Instal dependensi & jalankan server pengembangan
npm install
npm run dev

# 3. Verifikasi quality gate wajib
npm run typecheck
npm test
npm run build
```
