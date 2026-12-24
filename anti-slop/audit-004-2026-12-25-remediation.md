# antislop Audit 004: Follow-Up Remediation (Audit 003 #21-#43 & Rebrand `VOKTRA`)

- **Tanggal:** 2026-12-25
- **Proyek:** VOKTRA (repo `VOKTRA-Desktop`)
- **Commit:**
  - `7492133` — `refactor(brand): rename visible app branding from VOKTRA-Desktop to VOKTRA` (11 file)
  - `874b5e7` — `fix(ui,a11y,catalog,api): remediate all 23 audit-003 findings (#21-#43)` (32 file)
- **Domain Produksi:** `https://voktra.1tsmeraffstudio.my.id` (`DEPLOYED_HEAD=874b5e7`)
- **Referensi:** `anti-slop/audit-003-2026-12-25.md`

---

## Ringkasan Perbaikan (#21-#43)

| # | Prioritas | Aturan | Ringkasan Perbaikan | Status |
| --- | --- | --- | --- | --- |
| 21 | HIGH | R-38 / R-27 / R-17 | `isDisplayableJamendoPlaylist()` menyaring playlist kosong/spam/email/URL; `trackCountKnown: false` menyembunyikan angka `0 Trek` palsu pada `HomePage` & `ExplorePage`; `user_name` email/URL tidak lagi ditampilkan | FIXED & VERIFIED LIVE (`jamendoPlaylistCount: 0`, `playlistSectionHasEmail: false`) |
| 22 | HIGH | R-03 | `.voktra-range` (`height: 44px`, track tipis `6px`, thumb `14px`) untuk seek & volume; tautan artis/album pada hero & `AlbumDetailPage` diberi `min-h-11` | FIXED & VERIFIED LIVE (`seekHeight: 44`, `volHeight: 44`, hero links `44px`) |
| 23 | HIGH | R-03 | Kontrol Shuffle, Repeat, dan Mute ditambahkan ke `TheaterVisualizerOverlay` untuk paritas mobile `<600px` | FIXED & VERIFIED LIVE (semua 7 tombol dialog hadir) |
| 24 | HIGH | R-32 | `useFocusTrap` dipasang pada mobile `LeftSidebar` dan mobile/tablet `RightContextPane` (`Escape`, tab trap, restore focus) | FIXED & VERIFIED LIVE (`trappedStops: 6/6 true`, restore ke `Buka menu navigasi`, Queue tutup via `Escape`) |
| 25 | HIGH | R-32 | Tab `LibraryPage` dilengkapi `id`, `aria-controls`, `role="tabpanel"`, `aria-labelledby`, `tabIndex`, serta panah/Home/End; `AddToPlaylistButton` mengelola fokus awal, panah, dan restore fokus | FIXED & VERIFIED LIVE (`activeTabAfterArrow: library-tab-playlists`) |
| 26 | HIGH | R-39 | `LoginPage` & `RegisterPage` menautkan pesan error ke input via `aria-describedby` + `id` + `role="alert"`; edit playlist `PlaylistDetailPage` memakai `<label htmlFor>` tampak | FIXED & VERIFIED LIVE (`login-identifier-error` & `login-password-error`, `role="alert"`) |
| 27 | HIGH | R-38 | Fallback genre hardcoded `'Elektronik'` dihapus dari `HomePage` & `RightContextPane` (disembunyikan saat `genre` kosong) | FIXED |
| 28 | HIGH | R-27 / R-03 | Banner error `BottomPlayerDock` memakai `break-words` (tanpa `truncate`); `LikeButton` menampilkan pesan error penuh secara inline untuk perangkat sentuh | FIXED |
| 29 | MEDIUM | R-38 | Utility murni `decodeHtmlEntities()` diterapkan pada `jamendoDtoParsers.ts` & `audiusDtoParsers.ts` tanpa `dangerouslySetInnerHTML` | FIXED & VERIFIED (`hasRawAmp: false`, unit test `Bessonn&sa`) |
| 30 | MEDIUM | R-27 / R-40 | `imageFallbackUrls` ditambahkan ke `ArtistBrief`; `ArtworkFrame` melacak origin gagal agar tidak retry host mati dan menampilkan inisial bila semua kandidat gagal; fallback diteruskan pada `ArtistDetailPage` & `ExplorePage` | FIXED |
| 31 | MEDIUM | R-40 | `LoginPage`, `RegisterPage`, `LibraryPage` diubah ke `lazy()`; `manualChunks` di `vite.config.ts` memecah vendor (`react-vendor`, `tanstack-vendor`, `ui-vendor`) | FIXED (`index` turun `524.92 kB` -> `148.86 kB`, `0` warning Vite) |
| 32 | MEDIUM | R-09 | Pill duplikat `Error Aplikasi` dihapus dari `AppErrorBoundary`; badge `NotFoundPage` diringkas menjadi `404` | FIXED |
| 33 | MEDIUM | R-06 | Label enum `QuickSearchModal` (`Trek`, `Album`, `Artist`, `Playlist`) dan `repeatMode` (`Nonaktif`, `Semua`, `Satu`) dipetakan ke label manusia Indonesia | FIXED & VERIFIED LIVE (`Mode ulangi: Nonaktif`) |
| 34 | MEDIUM | R-39 | `<canvas>` `TheaterVisualizerOverlay` diberi `aria-hidden="true"` dan dimensi backing disinkronkan lewat `ResizeObserver` | FIXED & VERIFIED LIVE (`aria-hidden="true"`, `896x224 == 896x224`) |
| 35 | MEDIUM | R-39 / R-27 | `AuthLayout` menjadikan judul form sebagai `<h1>` (wordmark `<p>` di `<aside>`); state error detail memakai `headingLevel="h1"` dan menyembunyikan `Coba Lagi` pada error 404/`NOT_FOUND` | FIXED & VERIFIED LIVE (`/login` `h1: "Masuk ke Sinyal"`, `/artists/...` `h1: "Artis Tidak Ditemukan"`, `hasRetryBtn: false`) |
| 36 | MEDIUM | R-39 | `alt` gambar hero/dock/context/theater menjadi `Sampul <judul trek>`; thumbnail baris trek yang sudah berteks judul memakai `alt=""` | FIXED & VERIFIED LIVE (`Sampul Trap Jumpin`, `47/47` row `alt=""`) |
| 37 | LOW | DESIGN.md | Brand tampilan `VOKTRA-Desktop` diganti `VOKTRA` pada `index.html`, `src/`, `.env*.example`, `DESIGN.md`, `README.md`, `Dockerfile`, `docker-compose.yml`, serta `.env.production` VPS (`VITE_APP_NAME=VOKTRA`) | FIXED & VERIFIED LIVE (`loginTitle: "VOKTRA: Stream Beyond the Signal."`, `hasLegacyBrand: false`) |
| 38 | LOW | R-11 | Rasio cover playlist `LibraryPage` distandarkan ke `aspect-square` (`360x360`) | FIXED |
| 39 | LOW | R-39 | `tokens.css` menambah `cursor: pointer` untuk `label[for]`/checkbox/radio; varian duplikat `yellow` dihapus dari `uiPrimitives.tsx`; fallback email `LeftSidebar` menjadi `Sesi tamu` | FIXED |
| 40 | LOW | R-39 / R-40 | Placeholder geometris `public/favicon.svg` + `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` ditambahkan (dapat diganti ikon final pemilik sesuai R-23) | FIXED & VERIFIED LIVE (`200:image/svg+xml`) |
| 41 | LOW | R-03 / R-27 | Listener `matchMedia('(min-width: 1024px)')` di `AppShellLayout` otomatis menutup Queue saat viewport mengecil di bawah `lg` | FIXED & VERIFIED LIVE (`queueVisibleDesktop: true`, `queueVisibleAfterShrink: 0`) |
| 42 | LOW | R-34 | `AppShellLayout` & `AuthLayout` menyinkronkan `--voktra-accent*` ke `document.documentElement.style`; seleksi teks `index.html` memakai token CSS | FIXED & VERIFIED LIVE (`Rose Crimson`: `--voktra-accent: #FB7185`, `--voktra-on-accent: #000000`) |
| 43 | LOW | R-27 | `POST /api/v1/auth/refresh` memeriksa keberadaan cookie sebelum mengonsumsi bucket `refreshIp` agar cold-load tanpa sesi tidak mengunci IP bersama | FIXED & VERIFIED LIVE (`35/35` cookieless -> `401`, `0` -> `429`) |

---

## Bukti Verifikasi Akhir

- **Frontend:** `npm run typecheck` exit `0`, `npm test` **20/20 file (96/96 tes lulus)**, `npm run build` exit `0` (**0 warning**, chunk terbesar `react-vendor` `223.22 kB`, `index` `148.86 kB`).
- **Server:** `npm run build` exit `0`, `npm test` **1/1 file (6/6 tes lulus)**; `server/dist/auth/routes.js` disinkronkan ke VPS dan `voktra-api` di-restart.
- **Live VPS (`874b5e7`):**
  - `STATIC_HEALTHZ=200`, `API_HEALTHZ=200`, `FAVICON_STATUS=200:image/svg+xml`.
  - `voktra-api=active` (`MemoryCurrent` **`25.0 MiB`** pasca-restart), `nginx=active`, `sangkala-api=active`, `9router=inactive` (tidak disentuh).
  - RAM tersedia: **`597 MiB / 836 MiB`**.
  - `localStorage.length === 0`, `sessionStorage.length === 0`, `0` CSP violation, `0` JS error, `0` overflow pada `1440x900` dan `375x812`.
  - Catatan minor console live: 2x `401` cold-load refresh (diharapkan) dan 2x `ERR_CONNECTION_REFUSED` dari node komunitas Audius eksternal.
  - Database SQLite dibersihkan kembali ke **`0` baris** di seluruh 7 tabel.
- **Catatan Aset:** `public/favicon.svg` adalah placeholder geometris minimal (3 bar sinyal `#FFFFFF`/`#0000EE` di atas `#000000`) agar bebas error 404/HTML fallback; pemilik dapat menggantinya dengan aset ikon final kapan saja.
