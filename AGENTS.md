# AGENTS.md — Panduan Kerja Agen AI & Pengembang VOKTRA-Desktop

Dokumen ini adalah panduan rekayasa wajib (*Context Priming*) bagi agen AI dan pengembang di repositori **VOKTRA-Desktop** (*"Stream Beyond the Signal."*), mengikuti metodologi **Disciplined Vibe Coding (Modul 5 IPL)**.

---

## 1. Sumber Kebenaran (Source of Truth)

Sebelum merencanakan atau menulis kode, baca dokumen sesuai urutan otoritas berikut:
1. **[PRD.md](PRD.md)** — Core User Flows, Data Model, Tech Stack & Anti-Patterns, Acceptance Criteria.
2. **[todo.md](todo.md)** — Peta eksekusi *vertical slicing* bertahap.
3. **[docs/VOKTRA_DESKTOP_SRS.md](docs/VOKTRA_DESKTOP_SRS.md)** — Spesifikasi kebutuhan fungsional (`FR-01`–`FR-21`) & non-fungsional (`NFR-01`–`NFR-10`).
4. **[docs/VOKTRA_DESKTOP_SDD.md](docs/VOKTRA_DESKTOP_SDD.md)** — Arsitektur 3-Tier, `ADR-W01`–`ADR-W08`, 3-Pane UI, & Test Plan (`TC-W01`–`TC-W16`).
5. **[docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md)** — Cetak biru S.O.L.I.D., MVC/Clean Architecture, Clean Code, & Defensive Programming.

---

## 2. Tech Stack Terpilih (Opsi 1)

- **Core:** React 19 + TypeScript (`strict: true`) + Vite 6
- **Routing & State:** TanStack Router + TanStack Query v5 + Zustand
- **Styling & Motion:** Tailwind CSS v4 + CSS Variables (`tokens.css`) + Motion
- **Desktop & Audio:** HTML5 `<audio>` + Web Audio API (`AnalyserNode`) + `navigator.mediaSession` + `BroadcastChannel` + Radix UI + `@dnd-kit` + `@tanstack/react-virtual` + Lucide Icons
- **Testing:** Vitest + React Testing Library + Playwright

---

## 3. Aturan Wajib: S.O.L.I.D., MVC/Clean Architecture & Clean Code

1. **Single Responsibility (SRP) & Pemisahan MVC/Feature-First:**
   - `domain/` (Model & Validator murni) tidak boleh mengimpor React, Zustand, atau HTTP client.
   - `data/` (Repository) hanya mengurus komunikasi API/Mock dan pemetaan DTO.
   - `presentation/` (View React) hanya merender UI dan memanggil *Controller/Store*—dilarang menaruh logika validasi atau `fetch`/`axios` langsung di dalam komponen JSX.
2. **Open/Closed (OCP) & Liskov Substitution (LSP):**
   - Gunakan polimorfisme (*Strategy Pattern* + *Registry*) untuk perilaku yang bervariasi (contoh: `IRepeatStrategy`, `IAccentThemeStrategy`, `IAuthRepository`). Dilarang menggunakan `if/else` atau `instanceof` bertingkat yang harus diedit setiap kali varian baru ditambah.
3. **Interface Segregation (ISP) & Dependency Inversion (DIP):**
   - Pecah interface agar ramping (`src/core/contracts/`). Modul tingkat tinggi bergantung pada interface, dirakit melalui `src/core/di/container.ts`.
4. **Defensive Programming & Keamanan:**
   - Validasi seluruh parameter input menggunakan *guard clauses* yang melempar `DomainValidationError`.
   - Dilarang menulis API key, token, atau URL rahasia secara *hardcoded* di kode sumber; gunakan `import.meta.env` melalui `src/core/config/env.ts`.
   - `access_token` hanya disimpan di memori RAM; `localStorage` hanya untuk preferensi non-sensitif (`accent_theme`, `volume`, `is_muted`, `PendingPlayQueue`).
5. **Clean Code:**
   - Gunakan `camelCase` untuk variabel/fungsi, `PascalCase` untuk kelas/komponen/tipe, `UPPER_SNAKE_CASE` untuk konstanta global.
   - Jaga fungsi tetap ringkas dan berfokus satu tugas; hindari *noise comments* atau *journal comments*.

---

## 4. Aturan Design System Persona & Kontras WCAG 2.1 AA (`NFR-03`)

- **Geometri Tajam:** Wajib `border-radius: 0px`, border tegas `2px solid #FFFFFF`, dan potongan diagonal (`clip-path`).
- **Aturan Kontras Wajib (`>= 4,5:1`):**
  - Latar utama `#0A0B0F` (*Obsidian Black*), permukaan `#161922` (*Dark Surface*), teks primer `#FFFFFF`, teks sekunder `#94A3B8`.
  - **DILARANG** memasang teks `#FFFFFF` di atas `#00E5FF` (*Electric Cyan*), `#FF1E38` (*Rebel Crimson*), atau `#FFE600` (*Signal Yellow*). **Wajib gunakan `#0A0B0F`** pada latar ketiga warna aksen tersebut.

---

## 5. Siklus Kerja & Verifikasi Wajib

1. Terapkan aturan **Satu Fitur/Task, Satu Sesi Chat** untuk mencegah *context rot*.
2. Kerjakan satu Task dari `todo.md` pada branch fitur Git terpisah menggunakan siklus: **Explore → Plan → Implement → Verify → Commit**.
3. Jalankan perintah verifikasi berikut sebelum melakukan *commit*:
   ```powershell
   npm run typecheck
   npm test
   npm run build
   ```
4. Pastikan file `.env*` tidak pernah ikut ter-commit ke Git.
