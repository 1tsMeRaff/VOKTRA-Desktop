# VOKTRA

> *"Stream Beyond the Signal."*

Aplikasi pemutar musik *online streaming* versi **Web Desktop** dalam ekosistem **VOKTRA** (nama repositori/folder: `VOKTRA-Desktop` untuk membedakannya dari aplikasi mobile [VOKTRA](../VOKTRA/README.md)), dirancang untuk berbagi backend REST API (`/api/v1`) dan penyimpanan media yang sama dengan aplikasi mobile serta mendukung katalog publik **Audius Live**. Tata letak menggunakan **3-Pane Persistent Desktop App Shell** dengan sistem visual nokturnal minimalis mengikuti spesifikasi alpha Spotify yang terdokumentasi di [DESIGN.md](DESIGN.md).

---

## Fitur Utama (Task 1 s.d. Task 8)

- **Fondasi S.O.L.I.D. & Keamanan Token:** *Single-flight* `401` refresh lock, penyimpanan `access_token` murni di memori RAM (`InMemoryTokenStore`), nol penulisan `localStorage`/`sessionStorage` di `src/`, validasi input domain, serta dukungan Mode Demo lokal (`VITE_USE_MOCK_API=true`) dan mode `audius`.
- **3-Pane Persistent App Shell:** `LeftSidebar` (collapsible + slide-over drawer di mobile), Center Viewport (`<Outlet />`), `RightContextPane` (Track Inspector + Active Queue interaktif), dan `BottomPlayerDock` solid `#000000` yang persisten lintas rute.
- **Eksplorasi, Quick Search (`Ctrl+K`) & Detail Katalog:** Command Palette keyboard-accessible dengan debounce & `AbortSignal`, halaman `/explore` dengan filter kategori dan bar pencarian pill `500px`, serta detail `/albums/$albumId`, `/artists/$artistId`, dan `/playlists/$playlistId`.
- **Web Audio Engine, Theater Visualizer & OS Media Session:** `WebAudioEngine` (`HTMLAudioElement` + `AnalyserNode` + `GainNode`) & `MockAudioEngine`, overlay `<canvas>` spektrum (`F` / `Esc`), aturan *Previous* 3 detik, pintasan keyboard global (`Space`, `M`, `F`, `Ctrl+K`), dan sinkronisasi multi-tab (`BroadcastChannel`).
- **Library Vault, Optimistic Like & Playlist Reorder:** Halaman `/library` (`Trek Disukai` & `Playlist Saya`), *optimistic update* + *automatic rollback*, Playlist CRUD, reorder via Drag-and-Drop native maupun tombol Move Up/Down, serta pelacak putar `>= 30s` anti-seek-cheat (`PlayTracker`).
- **Sistem Desain Spotify Alpha (`DESIGN.md`) & Pengaturan:** Kanvas `#121212`, permukaan `#000000`, garis pemisah `#292929`, border kontrol `#7C7C7C`, tipografi `SpotifyMixUI` (tanpa font eksternal pemblokir render), tema default **Electric Blue (`#0000EE` / `#FFFFFF`, `9.40:1`)** serta 4 tema alternatif (`Glacier Cyan`, `Rose Crimson`, `Studio Amber`, `Monochrome Silver`) terverifikasi WCAG 2.1 AA di `/settings`.

---

## Peta Dokumentasi & Audit

| Dokumen | Peran | Tautan |
| :--- | :--- | :--- |
| **Design System (`DESIGN.md`)** | Kontrak arah visual resmi, token warna/spacing/radius/shadow/motion, & kontras WCAG terverifikasi | [DESIGN.md](DESIGN.md) |
| **Product Requirements (PRD)** | *Source of Truth* AI: Core Flows, Data Model, Tech Stack & Anti-Patterns (v1.1) | [PRD.md](PRD.md) |
| **Daftar Tugas (`todo.md`)** | Peta eksekusi *vertical slicing* bertahap (Fase 0 s.d. Task 8) | [todo.md](todo.md) |
| **Panduan Agen (`AGENTS.md` / `CLAUDE.md`)** | *Context Priming*: aturan S.O.L.I.D., MVC/Clean Architecture, Clean Code, & WCAG | [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |
| **SRS VOKTRA-Desktop (IEEE 830, v1.1)** | Spesifikasi kebutuhan fungsional (`FR-01` s.d. `FR-21`), Use Case, & NFR (`NFR-01` s.d. `NFR-10`) | [docs/VOKTRA_DESKTOP_SRS.md](docs/VOKTRA_DESKTOP_SRS.md) |
| **SDD VOKTRA-Desktop (IEEE 1016, v1.1)** | Arsitektur 3-Tier, `ADR-W01` s.d. `ADR-W08`, 3-Pane UI, CORS, & Test Plan (`TC-W01` s.d. `TC-W16`) | [docs/VOKTRA_DESKTOP_SDD.md](docs/VOKTRA_DESKTOP_SDD.md) |
| **Panduan Deploy VPS** | Blueprint Docker + Nginx Alpine & opsi Nginx static hosting | [docs/VPS_DEPLOYMENT.md](docs/VPS_DEPLOYMENT.md) |
| **Laporan QA Awal (Arsip)** | Snapshot audit keamanan & QA tanggal 2026-12-17 (era tema awal) | [docs/QA_SECURITY_A11Y_AUDIT_REPORT.md](docs/QA_SECURITY_A11Y_AUDIT_REPORT.md) |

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
