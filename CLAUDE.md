# Project Context & Engineering Rules (CLAUDE.md)

Instruksi sistem (*Context Priming*) untuk seluruh sesi agen AI di repositori **VOKTRA-Desktop**.

## 1. Prinsip Desain (S.O.L.I.D.)
- **SRP:** Satu modul/kelas hanya memiliki satu tanggung jawab. Pisahkan domain/validator (Model), repository/controller (Logika & Data), dan komponen React (View).
- **OCP:** Gunakan interface/strategy + registry untuk perilaku yang bervariasi (`IRepeatStrategy`, `IAccentThemeStrategy`, `I*Repository`); dilarang memakai percabangan `if-else` bertingkat atau `instanceof`.
- **LSP & ISP:** Implementasi harus dapat menggantikan kontraknya tanpa merusak ekspektasi; pecah interface di `src/core/contracts/` agar ramping dan spesifik.
- **DIP:** High-level module wajib bergantung pada abstraksi (`src/core/contracts/`), bukan class konkret; rakit dependensi di `src/core/di/container.ts`.

## 2. Pola Arsitektur (Feature-First MVC / Clean Architecture)
- Pisahkan kode di `src/core/` dan `src/features/<fitur>/` ke dalam `domain/` (Model & Validator), `data/` (Repository), `application/` (Controller/Store), dan `presentation/` (Pure React View).
- Komponen React dilarang melakukan pemanggilan HTTP atau validasi bisnis langsung.

## 3. Disiplin Clean Code, Defensive Programming & Keamanan
- **Naming:** Kata benda untuk tipe/kelas/variabel (`PascalCase`/`camelCase`), kata kerja untuk fungsi/metode (`camelCase`).
- **Function:** Ringkas, satu tujuan, dan gunakan *early return* / *guard clauses*.
- **Comments:** Jangan tulis *noise comments* atau *journal comments*.
- **Defensive & Security:** Validasi seluruh input publik dengan `DomainValidationError`. Dilarang keras menaruh kredensial/API key secara *hardcoded* di kode sumber atau menyimpan `access_token` di `localStorage`.
- **Design System WCAG 2.1 AA:** Wajib `border-radius: 0`, teks di atas `#00E5FF` / `#FF1E38` / `#FFE600` wajib `#0A0B0F` (dilarang `#FFFFFF`).

## 4. Alur Kerja Agen (Disciplined Vibe Coding)
- Selalu baca `PRD.md`, `todo.md`, dan `AGENTS.md` sebelum menulis kode.
- Gunakan siklus **Explore → Plan → Implement → Verify → Commit** untuk satu task pada satu waktu di branch Git fitur (`feat/*`).
- Verifikasi setiap perubahan dengan `npm run typecheck`, `npm test`, dan `npm run build` sebelum `git commit`.
