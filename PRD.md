# Product Requirements Document (PRD): VOKTRA-Desktop

**Produk:** **VOKTRA-Desktop**, *"Stream Beyond the Signal."*  
**Versi:** 1.1 (Selaras [DESIGN.md](DESIGN.md), SRS/SDD VOKTRA-Desktop v1.1, & Modul 5 IPL)  
**Dokumen Teknis:** [DESIGN.md](DESIGN.md) · [SRS](docs/VOKTRA_DESKTOP_SRS.md) · [SDD](docs/VOKTRA_DESKTOP_SDD.md) · [Analisa S.O.L.I.D.](docs/DISCIPLINED_VIBE_CODING_AND_SOLID.md)  

---

## 1. Core User Flows

1. **Onboarding & Autentikasi Web (`FR-01`, `FR-02`, `FR-21`):**
   - Pengguna membuka URL aplikasi, masuk menggunakan kredensial valid atau mendaftar (`username` 3-30 `[a-zA-Z0-9_]`, `email` <= 120, `password` 8-72 huruf+angka), masuk sebagai Tamu pada mode `audius` + mock auth, atau menjalankan Mode Demo lokal (`VITE_USE_MOCK_API=true`).
   - Sesi bertahan saat *refresh* halaman pada mode backend; `401` ditangani dengan *single-flight refresh lock*.
2. **Eksplorasi & Quick Search (`FR-03`, `FR-04`, `FR-05`, `FR-17`):**
   - 3-Pane Desktop App Shell menampilkan *Home Feed* (*Trek Unggulan*, *Lagu Populer*, *Playlist Pilihan*), navigasi *Left Sidebar* (drawer di mobile `< 1024px`), pencarian cepat (`Ctrl+K`) *debounced* `250 ms` (min 2 karakter) dengan filter kategori di `/explore`, serta halaman detail Artis, Album, dan Playlist.
3. **Streaming Audio Persisten, Visualizer & OS Media Session (`FR-06`, `FR-07`, `FR-09`, `FR-16`, `FR-19`):**
   - Mengetuk lagu memutar audio via `HTMLAudioElement` (*HTTP Range 206*) pada *Bottom Persistent Player Dock*.
   - Tombol *Previous* mematuhi aturan `> 3 detik` (seek ke `00:00`) vs `<= 3 detik` (trek sebelumnya).
   - Mode *Theater* (`F`) menampilkan visualizer spektrum `<canvas>` (`Web Audio API AnalyserNode`), tunduk pada `prefers-reduced-motion: reduce`.
   - Kontrol OS desktop (Windows SMTC / macOS / Linux MPRIS) tersinkron via `navigator.mediaSession`.
4. **Antrean, Drag-and-Drop Playlist & Riwayat 30 Detik (`FR-08`, `FR-11` s.d. `FR-13`, `FR-18`):**
   - Pengguna mengelola antrean di *Right Context Pane* (`Queue Aktif`), menandai *Like*, menambahkan lagu lewat menu `AddToPlaylistButton`, mengubah urutan trek via drag-and-drop atau tombol Move Up/Down, dan sistem mencatat riwayat putar idempoten (`client_play_id`) saat akumulasi dengar aktual `>= 30 detik`.
5. **Tema Aksen WCAG & Multi-Tab Sync (`FR-14`, `FR-20`):**
   - Pengalih tema di `/settings` mendukung **Electric Blue (`#0000EE` / `#FFFFFF`, default)**, **Glacier Cyan (`#22D3EE`)**, **Rose Crimson (`#FB7185`)**, **Studio Amber (`#FBBF24`)**, dan **Monochrome Silver (`#E4E4E7`)** dengan validasi kontras `>= 4.5:1`.
   - Sinkronisasi *Single Active Playback* antar-tab dijalankan melalui `BroadcastChannel`.

---

## 2. Data Model & Schema

Seluruh model klien TypeScript mencerminkan 9 tabel PostgreSQL dan 24 operasi REST API `/api/v1` (serta parser DTO khusus untuk mode `audius`):
- **`UserSummary`:** `{ id: UUID, username, email, avatarUrl?, accentTheme: 'blue' | 'cyan' | 'crimson' | 'amber' | 'silver' }`
- **`ArtistBrief` / `ArtistDetail`:** `{ id, name, bio?, imageUrl?, albums?, topTracks? }`
- **`AlbumBrief` / `AlbumDetail`:** `{ id, title, coverUrl?, coverFallbackUrls?, releaseYear?, artist?, tracks? }`
- **`Track`:** `{ id, title, genre?, durationMs (> 0), audioUrl?, isLiked, artist, album, attribution? }`
- **`PlaylistSummary` & `PlaylistDetail`:** `{ id, title (1..100), description? (<= 500), coverUrl?, trackCount, tracks? }`
- **`PendingPlayItem`:** `{ trackId, clientPlayId: UUID, playedMs (>= 30000), playedAt: ISO8601 }`

---

## 3. Tech Stack & Constraints

### Tech Stack Terpasang
- **Core:** React 19 + TypeScript (`strict: true`) + Vite 6
- **Routing & State:** TanStack Router + TanStack Query v5 + Zustand
- **Styling & Ikon:** Tailwind CSS v4 + CSS Variables (`src/core/theme/tokens.css`) + `lucide-react`
- **UI & Audio Desktop:** HTML5 Audio + Web Audio API (`AnalyserNode`) + `navigator.mediaSession` + `BroadcastChannel`
- **Testing:** Vitest + React Testing Library (+ Playwright untuk verifikasi visual/interaktif)

### Larangan Keras (Anti-Patterns)
1. **Pelanggaran S.O.L.I.D.:** Dilarang menaruh logika bisnis, validasi, atau pemanggilan HTTP di dalam komponen View React (wajib patuh **SRP** & **MVC/Clean Architecture**). Dilarang memakai `if/else` atau `instanceof` bertingkat untuk perilaku yang bervariasi seperti mode Repeat atau Tema (wajib patuh **OCP** & **LSP** via polimorfisme/registry). Dilarang memaksa modul bergantung pada interface gemuk (**ISP**) atau implementasi konkret (**DIP**).
2. **Keamanan & Secrets:** Dilarang keras menaruh API key, token, atau kredensial di dalam kode sumber (wajib via `.env` yang dilindungi `.gitignore`). Dilarang menulis ke `localStorage`/`sessionStorage` di dalam `src/` (`securityA11yAudit.test.ts`); `access_token` hanya hidup di RAM (`InMemoryTokenStore`).
3. **Design System & WCAG 2.1 AA (`NFR-03` & [DESIGN.md](DESIGN.md)):** Ikuti spesifikasi alpha Spotify (`#121212` kanvas, `#000000` permukaan, `#292929` divider, `#7C7C7C` border kontrol, `#FFFFFF` primer, `#B3B3B3` sekunder, radius `4/8/50/500/9999px`, tanpa glassmorphism). Dilarang memakai `#0000EE` sebagai teks/ikon langsung di atas `#121212` (`1.99:1`) atau `#000000` (`2.23:1`), dan dilarang memasang teks `#B3B3B3` di atas `#0000EE` (`4.48:1`). Gunakan `#FFFFFF` di atas `#0000EE` (`9.40:1`) dan `--voktra-accent-on-dark` pada latar gelap.
4. **Komentar Kode:** Dilarang menulis *noise comments* atau *journal comments*.

---

## 4. Acceptance Criteria

- **Type Safety & Build:** `npm run typecheck` dan `npm run build` lulus tanpa error.
- **Test Coverage:** Seluruh suite unit & integrasi Vitest (`src/core/__tests__/` dan `src/features/**/__tests__/`) serta pemeriksaan kontras WCAG lulus 100%, dilengkapi verifikasi klik dan viewport di Playwright (`375px`, `600px`, `768px`, `1440px`).
- **Performa & Audio:** `TTFA <= 1,5 detik`, target UI `60 FPS`, aturan Prev 3 detik dan akumulator riwayat 30 detik akurat, recovery URL & error banner berjalan tanpa crash.
