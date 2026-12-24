# AGENTS.md: Panduan Kerja Agen AI & Pengembang VOKTRA-Desktop

Dokumen ini adalah panduan rekayasa wajib (*Context Priming*) bagi agen AI dan pengembang di repositori **VOKTRA-Desktop** (*"Stream Beyond the Signal."*), mengikuti metodologi **Disciplined Vibe Coding (Modul 5 IPL)**.

---

## 1. Sumber Kebenaran (Source of Truth)

Sebelum merencanakan atau menulis kode, baca dokumen sesuai urutan otoritas berikut:
1. **[DESIGN.md](DESIGN.md)**: Kontrak arah visual resmi (spesifikasi alpha Spotify, token warna/spacing/radius/shadow/motion, rasio kontras WCAG 2.1 terverifikasi, dan aturan `antislop`).
2. **[PRD.md](PRD.md)**: Core User Flows, Data Model, Tech Stack & Anti-Patterns, Acceptance Criteria.
3. **[todo.md](todo.md)**: Peta eksekusi *vertical slicing* bertahap.
4. **[docs/VOKTRA_DESKTOP_SRS.md](docs/VOKTRA_DESKTOP_SRS.md)**: Spesifikasi kebutuhan fungsional (`FR-01` s.d. `FR-21`) & non-fungsional (`NFR-01` s.d. `NFR-10`).
5. **[docs/VOKTRA_DESKTOP_SDD.md](docs/VOKTRA_DESKTOP_SDD.md)**: Arsitektur 3-Tier, `ADR-W01` s.d. `ADR-W08`, 3-Pane UI, & Test Plan (`TC-W01` s.d. `TC-W16`).
6. **[docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md)**: Cetak biru S.O.L.I.D., MVC/Clean Architecture, Clean Code, & Defensive Programming.

---

## 2. Tech Stack Terpasang

- **Core:** React 19 + TypeScript (`strict: true`) + Vite 6
- **Routing & State:** TanStack Router + TanStack Query v5 + Zustand
- **Styling:** Tailwind CSS v4 + CSS Variables (`src/core/theme/tokens.css`) + `lucide-react`
- **Desktop & Audio:** HTML5 `<audio>` + Web Audio API (`AnalyserNode`) + `navigator.mediaSession` + `BroadcastChannel`
- **Testing:** Vitest + React Testing Library (+ Playwright untuk verifikasi visual/interaktif di browser)

---

## 3. Aturan Wajib: S.O.L.I.D., MVC/Clean Architecture & Clean Code

1. **Single Responsibility (SRP) & Pemisahan MVC/Feature-First:**
   - `domain/` (Model & Validator murni) tidak boleh mengimpor React, Zustand, atau HTTP client.
   - `data/` (Repository) hanya mengurus komunikasi API/Mock dan pemetaan DTO.
   - `presentation/` (View React) hanya merender UI dan memanggil *Controller/Store*; dilarang menaruh logika validasi atau `fetch`/`axios` langsung di dalam komponen JSX.
2. **Open/Closed (OCP) & Liskov Substitution (LSP):**
   - Gunakan polimorfisme (*Strategy Pattern* + *Registry*) untuk perilaku yang bervariasi (contoh: `IRepeatStrategy`, `IAccentThemeStrategy`, `IAuthRepository`). Dilarang menggunakan `if/else` atau `instanceof` bertingkat yang harus diedit setiap kali varian baru ditambah.
3. **Interface Segregation (ISP) & Dependency Inversion (DIP):**
   - Pecah interface agar ramping (`src/core/contracts/`). Modul tingkat tinggi bergantung pada interface, dirakit melalui `src/core/di/container.ts`.
4. **Defensive Programming & Keamanan:**
   - Validasi seluruh parameter input menggunakan *guard clauses* yang melempar `DomainValidationError`.
   - Dilarang menulis API key, token, atau URL rahasia secara *hardcoded* di kode sumber; gunakan `import.meta.env` melalui `src/core/config/env.ts`.
   - `access_token` hanya disimpan di memori RAM (`InMemoryTokenStore`). Test otomatis `src/core/__tests__/securityA11yAudit.test.ts` menolak penulisan `localStorage.setItem` dan `sessionStorage.setItem` di dalam `src/`.
5. **Clean Code:**
   - Gunakan `camelCase` untuk variabel/fungsi, `PascalCase` untuk kelas/komponen/tipe, `UPPER_SNAKE_CASE` untuk konstanta global.
   - Jaga fungsi tetap ringkas dan berfokus satu tugas; hindari *noise comments* atau *journal comments*.

---

## 4. Aturan Design System & Kontras WCAG 2.1 AA (`NFR-03`)

Seluruh aturan visual merujuk pada **[DESIGN.md](DESIGN.md)** (spesifikasi alpha Spotify):
- **Warna Inti & Permukaan Solid (tanpa glassmorphism):** Kanvas `#121212` (`--bg-base`), permukaan `#000000` (`--bg-surface`), hover `#181818` (`--bg-elevated`), garis pemisah `#292929` (`--border-subtle`), border kontrol interaktif `#7C7C7C` (`--border-control`, `4.49:1` di `#121212`, `5.03:1` di `#000000`).
- **Teks:** Primer `#FFFFFF` (`18.73:1` di `#121212`, `21.00:1` di `#000000`), sekunder `#B3B3B3` (`8.93:1` di `#121212`, `10.02:1` di `#000000`).
- **Aksen Default (`Electric Blue`):** `#0000EE` hanya boleh dipakai sebagai latar tombol CTA solid atau badge terisi dengan teks `#FFFFFF` (`9.40:1`). **Dilarang** memakai `#0000EE` sebagai warna teks/ikon langsung di `#121212` (`1.99:1`) atau `#000000` (`2.23:1`), dan **dilarang** memasang teks `#B3B3B3` di atas `#0000EE` (`4.48:1`). Gunakan `--voktra-accent-on-dark` (`resolveReadableOnDark`) untuk indikator aktif di latar gelap.
- **Tema Alternatif Terverifikasi (`ThemeRegistry`):** `Glacier Cyan` (`#22D3EE`), `Rose Crimson` (`#FB7185`), `Studio Amber` (`#FBBF24`), dan `Monochrome Silver` (`#E4E4E7`) memakai teks `#000000` (`>= 7.80:1`).
- **Tipografi, Radius, Shadow & Motion:** Stack `SpotifyMixUI` (tanpa font eksternal pemblokir render di `index.html`), `tabular-nums` untuk angka/durasi, spacing kelipatan `4px`, radius bertingkat (`4/8/50/500/9999px`), shadow inset `rgb(18, 18, 18) 0px 1px 0px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset`, kurva `cubic-bezier(0.3, 0, 0, 1)` (`100ms`/`220ms`/`500ms`), serta `prefers-reduced-motion: reduce`.
- **Responsivitas & Aksesibilitas:** Breakpoint `600px`, `768px`, dan `1024px` (3-pane desktop); nol horizontal overflow hingga `375px`; target sentuh minimal `44x44px`; focus outline `2px solid #FFFFFF` dengan `outline-offset: 2px`.

---

## 5. Siklus Kerja & Verifikasi Wajib

1. Terapkan aturan **Satu Fitur/Task, Satu Sesi Chat** untuk mencegah *context rot*.
2. Kerjakan satu Task dari `todo.md` pada branch fitur Git terpisah menggunakan siklus: **Explore -> Plan -> Implement -> Verify -> Commit**.
3. Jalankan perintah verifikasi berikut sebelum melakukan *commit*:
   ```powershell
   npm run typecheck
   npm test
   npm run build
   ```
4. Pastikan file `.env*` tidak pernah ikut ter-commit ke Git.
