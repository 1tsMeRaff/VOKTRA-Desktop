# Analisa Mendalam: Transformasi VOKTRA Mobile ke VOKTRA Web Desktop

**Produk:** **VOKTRA-Desktop** — *"Stream Beyond the Signal."*  
**Repositori Sumber:** `C:\Users\HP\Rafi\MyProject\VOKTRA` (Flutter Mobile v1.0 / SRS & SDD v2.1)  
**Repositori Target:** `C:\Users\HP\Rafi\MyProject\VOKTRA-Desktop` (Web Desktop Application)  
**Tanggal Analisa:** 17 Desember 2026  

---

## 1. Ringkasan Eksekutif

Dokumen ini menyajikan hasil audit menyeluruh terhadap proyek sumber **VOKTRA** (berbasis Flutter `3.47.7` / Dart `3.13.5`) serta analisa arsitektural untuk membangun **VOKTRA-Desktop** sebagai aplikasi pemutar musik *online streaming* khusus **Web Desktop** (browser modern di Windows, macOS, dan Linux).

Inti dari hasil analisa adalah sebagai berikut:
1. **Satu Ekosistem Backend Bersama:** VOKTRA-Desktop dirancang agar **100% kompatibel** dengan kontrak REST API (`/api/v1`, 24 operasi HTTP), skema basis data PostgreSQL (`9` tabel), dan infrastruktur media Cloudflare R2 milik proyek sumber tanpa perlu memecah basis data pengguna maupun katalog.
2. **Tidak Cukup Menggunakan `flutter build web`:** Meskipun repositori sumber menginisialisasi target `web`, aplikasi Flutter Mobile dioptimalkan untuk orientasi *portrait* satu tangan (`360–430 dp`), bergantung pada `just_audio` + `audio_service` yang ditujukan untuk layanan latar belakang Android/iOS, serta menghasilkan *bundle* CanvasKit yang berat untuk kebutuhan web desktop. Membangun klien Web Desktop yang native di DOM/Browser memberikan keunggulan drastis pada performa *First Load*, aksesibilitas keyboard, klik-kanan (*context menu*), *drag-and-drop* lintas panel, *Web Audio API visualizer*, serta integrasi *Media Session API* OS desktop.
3. **Penambahan Konfigurasi CORS & Keamanan Web:** Karena browser menerapkan *Same-Origin Policy* dan aturan ketat terkait token/autoplay, diperlukan konfigurasi CORS khusus pada Backend NestJS dan Cloudflare R2 (`Range` & `Content-Range`), mekanisme penyimpanan token yang tahan XSS, serta manajemen *Browser Autoplay Policy* dan koordinasi *multi-tab* (`BroadcastChannel`).

---

## 2. Audit Status Proyek Sumber (`VOKTRA` Mobile)

Berdasarkan inspeksi langsung terhadap kode sumber dan dokumentasi di `C:\Users\HP\Rafi\MyProject\VOKTRA`, berikut adalah pemetaan kondisi aktual proyek sumber:

### 2.1 Arsitektur & Fondasi yang Sudah Terimplementasi (Pasca-Sprint 1 & Sebagian Sprint 2)
| Komponen / Direktori | Status | Detail Implementasi di Proyek Sumber |
| :--- | :---: | :--- |
| **Dokumentasi & Kontrak** | Selesai | `PRD.md`, `AGENTS.md`, `TODO.md`, `docs/VOKTRA_SRS.md` (v2.1), `docs/VOKTRA_SDD.md` (v2.1), `docs/API_CONTRACT.md` (24 endpoint), `docs/DATABASE_SCHEMA.sql` (9 tabel), `docs/SETUP_GUIDE.md`. |
| **Konfigurasi & Data Demo** | Selesai | `lib/core/config/app_config.dart` (dukungan `--dart-define=API_BASE_URL` dan `USE_MOCK_API`), `lib/core/data/demo_catalog.dart` (4 artis, 4 album, 5 trek demo). |
| **Networking & Amplop API** | Selesai | `lib/core/network/api_response.dart`, `api_endpoints.dart`, `dio_client.dart` (*single-flight refresh lock* untuk `401`). |
| **Storage Lokal** | Selesai | `token_storage.dart` (`flutter_secure_storage`), `theme_cache.dart` (`shared_preferences`), `pending_play_queue.dart` (antrean retry offline). |
| **Design System Persona** | Selesai | `lib/core/theme/voktra_theme.dart` & `persona_widgets.dart` (`PersonaSkewContainer`, `DiagonalClipCard`, `VoktraSectionBadge`, `VoktraPrimaryButton`, `VoktraStatusBanner`, utilitas kontras WCAG `relativeLuminance` & `contrastRatio`). |
| **Router & Fitur Awal** | Selesai | `app_router.dart` (`ShellRoute` 3 tab), `features/auth/` (Splash, Login, Register + Mock/Remote repository), `features/home/` (Home Feed + Demo Mode fallback). |

### 2.2 Modul yang Belum Terimplementasi di Proyek Sumber (Target Sprint 2–4)
- **Klien Flutter:** `features/search/` (debounced search + genre filter), `features/catalog/` (Detail Artis & Detail Album), `features/player/` (`VoktraAudioHandler`, `AudioPlayerController`, Skewed Mini Player, Now Playing + `AudioSpectrumPainter`, Queue Sheet), serta `features/library/` (Liked Tracks, CRUD & Reorder Playlist, Profil & Logout).
- **Backend & Infrastruktur:** Layanan REST API **NestJS + PostgreSQL + Cloudflare R2** dijadwalkan dibangun terpisah dan digunakan bersama oleh klien Mobile maupun Web Desktop.

**Implikasi Strategis bagi VOKTRA-Desktop:**  
Karena backend belum berjalan saat ini, VOKTRA-Desktop **wajib** memiliki *Demo / Mock Data Layer* lokal (selaras dengan `demo_catalog.dart` dan `USE_MOCK_API` pada proyek sumber) sehingga seluruh UI/UX, Audio Engine, Queue, dan Playlist dapat dikembangkan serta diuji secara penuh sebelum terhubung ke server NestJS produksi.

---

## 3. Kesesuaian Ekosistem Bersama (Shared Backend & Contract)

VOKTRA-Desktop akan terhubung ke backend yang sama persis dengan VOKTRA Mobile. Berikut poin-poin kontrak yang **harus dipertahankan identik**:

1. **24 Operasi REST API (`/api/v1`):** Seluruh endpoint Auth (4), Profil & Preferensi (2), Eksplorasi & Detail (7), Likes (3), dan Playlist (8) menggunakan amplop JSON seragam:
   ```json
   { "success": true, "data": { ... }, "meta": null, "error": null }
   ```
2. **Skema 9 Tabel PostgreSQL:** `users`, `refresh_tokens`, `artists`, `albums`, `tracks`, `playlists`, `playlist_tracks` (tanpa duplikasi lagu, `DEFERRABLE` reorder), `user_liked_tracks`, dan `play_history` (idempoten via `client_play_id`).
3. **Aturan Bisnis & Validasi Ketat:**
   - `username` `3–30` karakter (`[a-zA-Z0-9_]`), `email` maks `120` karakter, `password` `8–72` karakter (huruf + angka).
   - Debounce pencarian `350–500 ms` (minimal `2` karakter tanpa filter genre).
   - Aturan tombol *Previous*: `position > 3 detik` mengulang lagu ke `00:00`, `<= 3 detik` pindah ke lagu sebelumnya.
   - Akumulator riwayat putar aktual `>= 30 detik` (hanya bertambah saat `playing == true`, kebal terhadap *seek*), mengirim `POST /api/v1/tracks/{id}/play` tepat **1 kali per sesi putar trek** dengan `client_play_id` (UUID v4).
   - *Signed CDN URL* berdurasi `4 jam` (`14400 detik`) dengan auto-recovery saat menerima `403`.
   - Tema aksen `'cyan'` (`#00E5FF`) dan `'crimson'` (`#FF1E38`) tersinkron ke `PATCH /api/v1/me/preferences`.

### Penyesuaian Wajib di Sisi Server/CDN untuk Web Desktop
Agar aplikasi Web Desktop dapat beroperasi penuh di browser modern, terdapat **3 kebutuhan tambahan** pada infrastruktur backend/storage yang tidak dibutuhkan oleh aplikasi mobile native:

1. **CORS pada Backend NestJS:** Mengizinkan origin Web Desktop (`Access-Control-Allow-Origin`), header `Authorization` & `Content-Type`, serta `Access-Control-Allow-Credentials: true` (jika menggunakan mode *HttpOnly Cookie* BFF/Backend).
2. **CORS & Range Header pada Cloudflare R2 CDN:**
   - Browser hanya mengizinkan `Web Audio API` (`AudioContext.createMediaElementSource` + `AnalyserNode` untuk *Audio Spectrum Visualizer*) membaca sampel audio lintas origin jika `<audio crossorigin="anonymous">` diaktifkan **dan** server CDN mengirimkan `Access-Control-Allow-Origin` yang valid. Tanpa header ini, visualizer akan membaca buffer nol (diam).
   - `Access-Control-Expose-Headers` wajib mengekspos `Content-Range`, `Accept-Ranges`, dan `Content-Length` agar *seeking* progresif (`206 Partial Content`) berjalan mulus di semua browser.
3. **Device Info & User-Agent:** Pengiriman `device_info` pada `/auth/login` dan `/auth/refresh` menggunakan identitas browser/OS desktop (mis. `"VOKTRA-Web/1.0 (Windows; Chrome)"`) untuk audit sesi pada tabel `refresh_tokens`.

---

## 4. Matriks Gap & Transformasi: Mobile → Web Desktop

| Aspek | VOKTRA Mobile (Flutter) | VOKTRA-Desktop (Web Desktop) | Dampak Arsitektural |
| :--- | :--- | :--- | :--- |
| **Tata Letak & Navigasi** | Layar portrait `360–430 dp`, `BottomNavigationBar` 3 tab (`ShellRoute`), *Mini Player* melayang di atas nav bar, *Now Playing* full-screen modal. | **3-Pane Persistent App Shell:** Left Navigation Sidebar (`240px`, dapat diciutkan) + Center Fluid Viewport (`1fr`, grid & tabel lagu desktop) + Right Dockable Queue/Inspector Panel (`320px`) + Bottom Persistent Player Bar (`84px`) + *Theater/Visualizer Mode*. | Tidak memakai bottom nav; seluruh halaman terbuka di area tengah sementara sidebar kiri dan bar pemutar bawah selalu menetap. |
| **Kepadatan Informasi** | Kartu lagu vertikal kompak untuk layar sempit. | Tabel trek desktop (*Track Data Table*) dengan kolom `#`, Sampul+Judul, Artis, Album, Genre, Durasi (`tabular-nums`), Aksi Cepat (Like, Add to Queue, Menu `...`). | Mendukung *hover state*, seleksi baris, dan pemindaian cepat koleksi ratusan lagu. |
| **Audio Engine** | `just_audio` (`setAudioSources`) + `audio_service`. | **HTML5 `HTMLAudioElement`** + **Web Audio API** (`AudioContext`, `GainNode`, `AnalyserNode` FFT untuk visualizer spektrum 60 FPS). | Wajib menangani *Browser Autoplay Policy* (AudioContext resume pada *user gesture*), gapless preloading trek berikutnya, dan CORS audio. |
| **Integrasi OS & Hardware** | Android `MediaSession` & iOS `MPNowPlayingInfoCenter`. | **W3C Media Session API** (`navigator.mediaSession`) untuk kontrol Windows SMTC, macOS Control Center, Linux MPRIS, serta tombol media keyboard fisik. | Metadata, artwork, posisi durasi, dan aksi `play`/`pause`/`seekto`/`previoustrack`/`nexttrack` tersinkron ke overlay media OS. |
| **Keamanan Token** | `flutter_secure_storage` (Android Keystore / iOS Keychain). | Browser tidak memiliki OS Keystore. `access_token` disimpan di **memori RAM** (closure/store), sedangkan `refresh_token` disarankan via **`HttpOnly; Secure; SameSite=Lax` Cookie** (melalui BFF atau endpoint cookie backend) atau `sessionStorage` dengan mitigasi XSS ketat. | Menghindari penyimpanan token sensitif secara terbuka di `localStorage` pada lingkungan produksi. |
| **Input & Interaksi** | Sentuhan jari (*tap*, *swipe*, *long-press*). | **Mouse + Keyboard-First:** *Keyboard shortcuts* global (`Space`, `Ctrl+K`, panah, `M`, `L`, `Q`, `F`), *right-click context menu* kustom bergaya Persona, dan *drag-and-drop* lagu langsung ke playlist di sidebar. | Meningkatkan produktivitas desktop secara signifikan tanpa mengganggu aksesibilitas. |
| **Volume Control** | Mengandalkan tombol volume fisik perangkat keras. | **Slider Volume In-App & Tombol Mute** (`0%–100%`) yang tersimpan di `localStorage`. | Wajib ada di Web Desktop karena pengguna sering mengatur keseimbangan volume tab browser terhadap aplikasi lain. |
| **Multi-Tab Browser** | Aplikasi mobile berjalan sebagai satu instance tunggal. | Pengguna dapat membuka lebih dari satu tab browser VOKTRA secara bersamaan. | Membutuhkan **`BroadcastChannel`** agar saat satu tab mulai memutar lagu, tab lain otomatis menjeda audio (*single active playback*) dan tema/like tersinkron. |
| **Identitas Visual Persona** | `PersonaSkewContainer`, `DiagonalClipCard`, `AudioSpectrumPainter` (`RepaintBoundary`). | CSS `transform: skewX(-6deg..-8deg)`, `clip-path: polygon(...)`, border tegas `2px solid #FFFFFF`, `border-radius: 0`, CSS Variables untuk ganti tema `Cyan ↔ Crimson` instan (`0 ms` re-render), dan `<canvas>` untuk visualizer. | Tetap mempertahankan 100% rasio kontras WCAG 2.1 AA (`#0A0B0F` wajib di atas `#00E5FF`, `#FF1E38`, dan `#FFE600`). |

---

## 5. Mengapa Tidak Menggunakan `flutter build web` dari Proyek Sumber?

Meskipun Flutter mendukung kompilasi ke Web, pendekatan tersebut **tidak direkomendasikan** untuk produk VOKTRA-Desktop karena kendala teknis berikut:
1. **Ukuran Muat Awal (*Initial Bundle Size*):** Flutter Web (CanvasKit) mengunduh runtime WebAssembly ~2–4 MB sebelum aplikasi merender piksel pertama, memperburuk metrik *Largest Contentful Paint* (LCP) dibanding aplikasi web native (~100–250 KB gzipped).
2. **Interaksi DOM & Desktop Native:** Elemen yang digambar di atas `<canvas>` (CanvasKit) tidak mendukung seleksi teks native, klik-kanan browser yang natural, pencarian halaman (`Ctrl+F`), dan *drag-and-drop* HTML5 antar elemen secara ringan.
3. **Aksesibilitas & Keyboard Focus:** Manajemen *tab-index*, `:focus-visible`, dan *screen reader* di browser jauh lebih presisi dan patuh WCAG 2.1 AA apabila menggunakan elemen semantik HTML (`<nav>`, `<main>`, `<button>`, `<table>`, `<input>`).
4. **Integrasi Web API Langsung:** Akses langsung ke `Web Audio API` (`AnalyserNode`), `navigator.mediaSession`, `BroadcastChannel`, dan `History API` lebih bersih tanpa lapisan *platform channel* / JS interop Dart yang rentan *overhead*.

---

## 6. Kesimpulan Analisa

VOKTRA-Desktop harus dibangun sebagai **aplikasi web desktop modern yang independen di sisi frontend**, dengan mempertahankan **kesetiaan penuh** terhadap:
- **Identitas & Design System:** *High-Contrast Kinetic Pop* (Obsidian `#0A0B0F`, Dark Surface `#161922`, Pure White `#FFFFFF`, Muted Slate `#94A3B8`, Electric Cyan `#00E5FF`, Rebel Crimson `#FF1E38`, Signal Yellow `#FFE600`, sudut tajam `0px`, dan tipografi `Archivo Black`, `Bebas Neue`, `Space Grotesk`).
- **Kontrak & Ekosistem Backend:** 24 endpoint `/api/v1` dan 9 tabel PostgreSQL.
- **Kualitas Audio & Keandalan:** *TTFA <= 1,5 detik*, akumulator riwayat 30 detik idempoten, pemulihan *Signed URL* `403`, dan ketahanan *offline* dengan mode demo lokal.
