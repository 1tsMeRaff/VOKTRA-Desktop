# VOKTRA-Desktop

> *"Stream Beyond the Signal."*

Aplikasi pemutar musik *online streaming* versi **Web Desktop** dalam ekosistem **VOKTRA**, dirancang untuk berbagi backend REST API (`/api/v1`) dan penyimpanan media yang sama dengan aplikasi mobile [VOKTRA](../VOKTRA/README.md), dengan tata letak **3-Pane Desktop App Shell** dan sistem antarmuka **High-Contrast Kinetic Pop** yang terinspirasi dari seri gim *Persona*.

---

## Peta Dokumentasi & Context Priming

| Dokumen | Peran | Tautan |
| :--- | :--- | :--- |
| **Product Requirements (PRD)** | *Source of Truth* AI: Core Flows, Data Model, Tech Stack & Anti-Patterns | [PRD.md](PRD.md) |
| **Daftar Tugas (`todo.md`)** | Peta eksekusi *vertical slicing* bertahap (Fase 0 – Task 7) | [todo.md](todo.md) |
| **Panduan Agen (`AGENTS.md` / `CLAUDE.md`)** | *Context Priming*: aturan S.O.L.I.D., MVC/Clean Architecture, Clean Code, & WCAG | [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) |
| **Analisa Modul 5 & S.O.L.I.D.** | Pemetaan *Disciplined Vibe Coding* (`MODUL 5 IPL.pdf`) & cetak biru S.O.L.I.D. | [docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md) |
| **Analisa Mobile → Web Desktop** | Audit repositori sumber `VOKTRA`, kesesuaian API/DB bersama, & kebutuhan CORS | [docs/ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md](docs/ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md) |
| **Pilihan Tech Stack** | Perbandingan 4 opsi tech stack, matriks skor pembobotan, & rekomendasi | [docs/TECH_STACK_OPTIONS.md](docs/TECH_STACK_OPTIONS.md) |
| **SRS VOKTRA-Desktop (IEEE 830, v1.0)** | Spesifikasi kebutuhan fungsional (`FR-01`–`FR-21`), Use Case, & NFR (`NFR-01`–`NFR-10`) | [docs/VOKTRA_DESKTOP_SRS.md](docs/VOKTRA_DESKTOP_SRS.md) |
| **SDD VOKTRA-Desktop (IEEE 1016, v1.0)** | Arsitektur 3-Tier, `ADR-W01`–`ADR-W08`, 3-Pane UI, CORS, & Test Plan (`TC-W01`–`TC-W16`) | [docs/VOKTRA_DESKTOP_SDD.md](docs/VOKTRA_DESKTOP_SDD.md) |

---

## Tech Stack Disetujui (Opsi 1)

- **Core:** React 19 + TypeScript (`strict: true`) + Vite 6
- **Routing & State:** TanStack Router + TanStack Query v5 + Zustand
- **Styling & Motion:** Tailwind CSS v4 + CSS Variables + Motion
- **Audio & Desktop:** HTML5 `<audio>` + Web Audio API (`AnalyserNode`) + `navigator.mediaSession` + `BroadcastChannel` + Radix UI + `@dnd-kit` + `@tanstack/react-virtual` + Lucide Icons
- **Testing:** Vitest + React Testing Library + Playwright

---

## Perintah Verifikasi Standar

```powershell
npm install
npm run typecheck
npm test
npm run build
```
