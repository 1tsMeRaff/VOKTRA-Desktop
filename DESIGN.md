# DESIGN.md (VOKTRA)

Kontrak arah visual resmi untuk **VOKTRA**, disusun dari spesifikasi alpha Spotify yang diberikan pemilik proyek dan difilter melalui aturan `antislop` (mode `DURING`).

## 1. Identitas & Design Read

- **Design Read:** Workstation audio web desktop bergaya nokturnal minimalis (`VOKTRA`) untuk sesi mendengarkan panjang yang mengikuti spesifikasi alpha Spotify: kanvas `#121212`, permukaan `#000000`, garis pemisah tipis `#292929`, cincin elevasi inset `#7C7C7C`, tipografi `SpotifyMixUI`, serta aksen utama biru elektrik `#0000EE` untuk CTA solid.
- **Dial:**
  - `ENERGY`: **1 (Calm)**: atmosfer ruang dengar redup dan tenang tanpa kilau neon atau ornamen berlebih, agar metadata dan cover artwork tetap menjadi fokus utama.
  - `RHYTHM`: **2 (Balanced)**: tata letak 3-pane pada desktop (`>= 1024px`), pergeseran grid mulai `600px`, satu kolom dengan slide-over drawer pada layar sempit (`< 1024px`), serta variasi komposisi antar bagian (banner unggulan, baris trek bernomor tanpa kotak berlapis, dan grid kartu playlist).
  - `MOTION`: **2 (Balanced)**: transisi responsif berbasis satu kurva `cubic-bezier(0.3, 0, 0, 1)` dengan tiga durasi (`100ms`, `220ms`, `500ms`), tanpa animasi dekoratif berulang, dan dihentikan saat `prefers-reduced-motion: reduce`.
- **Logo & Ikon Final ("Signal-V"):** Placeholder favicon sebelumnya sudah diganti aset vektor geometris final `"Signal-V"` (`viewBox="0 0 64 64"`, 3 poligon paralel bersudut `±4/9`, latar solid `#000000` untuk `public/favicon.svg`, `apple-touch-icon.png` `180×180`, `icon-192.png` `192×192`, `icon-512.png` `512×512`, dan `site.webmanifest`). Di dalam antarmuka, komponen `<VoktraLogo />` (`src/core/theme/VoktraLogo.tsx`) merender inline SVG transparan (`viewBox="8 12 48 40"`) tanpa `dangerouslySetInnerHTML`, dengan dua batang utama `#FFFFFF` dan batang sinyal kanan reaktif terhadap `var(--voktra-accent, #0000EE)`.

## 2. Spesifikasi Sumber (Alpha)

Data mentah dari spesifikasi Spotify yang menjadi rujukan utama:

```yaml
version: alpha
name: Spotify
description: "Spotify is a digital music service that gives you access to millions of songs."
sourceUrl: "https://www.spotify.com"

colors:
  primary: "#0000ee"
  on-primary: "#ffffff"
  background: "#121212"
  surface: "#000000"
  border: "#292929"
  text: "#b3b3b3"
  text-muted: "#ffffff"

typography:
  display:
    fontFamily: "SpotifyMixUI, CircularSp-Arab, CircularSp-Hebr, CircularSp-Cyrl, CircularSp-Grek, CircularSp-Deva, Helvetica Neue, helvetica, arial, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, MS Gothic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  heading:
    fontFamily: "SpotifyMixUI, CircularSp-Arab, CircularSp-Hebr, CircularSp-Cyrl, CircularSp-Grek, CircularSp-Deva, Helvetica Neue, helvetica, arial, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, MS Gothic"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "SpotifyMixUI, CircularSp-Arab, CircularSp-Hebr, CircularSp-Cyrl, CircularSp-Grek, CircularSp-Deva, Helvetica Neue, helvetica, arial, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, MS Gothic"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.5

spacing:
  base: 4px
  scale: [4, 8, 12, 16, 20, 24, 32, 36, 40, 48]

radius:
  sm: 4px
  md: 8px
  lg: 50px
  xl: 500px
  pill: 9999px

shadows:
  card: "rgb(18, 18, 18) 0px 1px 0px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset"
  elevated: "rgb(18, 18, 18) 0px 1px 0px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset"

motion:
  duration-fast: 100ms
  duration-base: 220ms
  duration-slow: 500ms
  easing: "cubic-bezier(0.3, 0, 0, 1)"

breakpoints: [600px]
```

## 3. Catatan Rekonsiliasi & Rasio Kontras Terverifikasi (WCAG 2.1)

Bagian ini mendokumentasikan anomali ekstraksi dari draf alpha dan mengganti estimasi rasio kontras dengan hasil perhitungan luminance relatif WCAG 2.x yang diverifikasi melalui skrip Python (`L = 0.2126*R + 0.7152*G + 0.0722*B`):

| Pasangan Warna (Depan / Latar) | Luminance | Rasio Terverifikasi | Status Normal (4.5:1) | Status Non-Teks (3.0:1) | Catatan Implementasi |
|---|---|---|---|---|---|
| `#FFFFFF` di `#000000` | 1.0000 / 0.0000 | **21.00:1** | PASS (AAA) | PASS | Teks utama dan kontrol aktif pada permukaan `#000000`. |
| `#FFFFFF` di `#121212` | 1.0000 / 0.0060 | **18.73:1** | PASS (AAA) | PASS | Estimasi draf alpha (~13:1) dikoreksi ke 18.73:1. |
| `#B3B3B3` di `#000000` | 0.4508 / 0.0000 | **10.02:1** | PASS (AAA) | PASS | Teks sekunder dan metadata di kartu/panel `#000000`. |
| `#B3B3B3` di `#121212` | 0.4508 / 0.0060 | **8.93:1** | PASS (AAA) | PASS | Estimasi draf alpha (~4.5:1) dikoreksi ke 8.93:1. |
| `#FFFFFF` di `#0000EE` | 1.0000 / 0.0617 | **9.40:1** | PASS (AAA) | PASS | Estimasi draf alpha (~13:1) dikoreksi ke 9.40:1. Aman untuk label CTA. |
| `#B3B3B3` di `#0000EE` | 0.4508 / 0.0617 | **4.48:1** | FAIL | PASS | Estimasi draf alpha (~3.5:1) dikoreksi ke 4.48:1. Dilarang digunakan untuk teks. |
| `#0000EE` di `#000000` | 0.0617 / 0.0000 | **2.23:1** | FAIL | FAIL | Dilarang digunakan sebagai warna teks, ikon, atau indikator langsung di latar `#000000`. |
| `#0000EE` di `#121212` | 0.0617 / 0.0060 | **1.99:1** | FAIL | FAIL | Dilarang digunakan sebagai warna teks, ikon, atau indikator langsung di latar `#121212`. |
| `#7C7C7C` di `#000000` | 0.2016 / 0.0000 | **5.03:1** | PASS (AA) | PASS | Warna inset dari token `shadow` dipakai untuk border kontrol interaktif. |
| `#7C7C7C` di `#121212` | 0.2016 / 0.0060 | **4.49:1** | FAIL (tipis) | PASS | Aman untuk garis kontrol non-teks (`>= 3:1`) dan ring fokus/kartu. |
| `#292929` di `#121212` | 0.0222 / 0.0060 | **1.29:1** | FAIL | FAIL | Khusus garis pemisah struktural non-interaktif (`--border-subtle`). |
| `#292929` di `#000000` | 0.0222 / 0.0000 | **1.44:1** | FAIL | FAIL | Khusus garis pemisah struktural non-interaktif (`--border-subtle`). |

Catatan rekonsiliasi data sumber:
1. **Label `text` vs `text-muted` terbalik pada YAML sumber:** Nilai `#ffffff` memiliki kontras tertinggi (18.73:1 di `#121212`) sehingga dipetakan ke `--text-primary: #FFFFFF`. Nilai `#b3b3b3` (8.93:1 di `#121212`) dipetakan ke `--text-secondary: #B3B3B3`.
2. **Penggunaan `#0000EE` yang aman terhadap WCAG:** Karena `#0000EE` gagal pada `#121212` (1.99:1) dan `#000000` (2.23:1), warna ini dipakai eksklusif sebagai latar tombol CTA solid atau badge terisi dengan teks `#FFFFFF` (9.40:1). Indikator aktif pada latar gelap (nomor trek aktif, ikon hati terisi, status Acak/Ulangi, garis navigasi aktif, slider audio, dan batang visualizer) menggunakan variabel `--voktra-accent-on-dark` yang otomatis beralih ke `#FFFFFF` saat aksen utama adalah `#0000EE`.
3. **Skala tipografi datar 16px pada YAML sumber:** Ketiga gaya di spesifikasi mentah tertulis `16px` dengan bobot `display: 400`, `heading: 600`, `body: 700`. Implementasi mempertahankan keluarga font `SpotifyMixUI` beserta fallback multibahasanya, sementara ukuran judul memakai skala responsif `clamp()` dan bobot terstruktur (`400` isi sekunder, `500` kontrol/baris trek, `600` subjudul/heading, `700` judul utama dan tombol CTA) agar keterbacaan katalog dan hierarki `<h1>`-`<h3>` jelas.
4. **Tema aksen tambahan di Pengaturan:** `Electric Blue` (`#0000EE` / `#FFFFFF`) menjadi tema default baru. Empat tema terdahulu (`Glacier Cyan`, `Rose Crimson`, `Studio Amber`, `Monochrome Silver`) tetap terdaftar di `ThemeRegistry` sebagai opsi pengguna di halaman `/settings` dengan rasio kontras masing-masing terverifikasi `>= 4.5:1`.

## 4. Sistem Tema & Token CSS (`src/core/theme/tokens.css`)

- **Latar & Permukaan:**
  - `--bg-base`: `#121212` (kanvas utama aplikasi, lebih hangat dari hitam pekat untuk sesi mendengarkan panjang)
  - `--bg-surface`: `#000000` (panel sidebar, header, dock pemutar, modal, dan kartu konten)
  - `--bg-elevated`: `#181818` (state hover lembut pada baris trek dan input)
- **Border & Garis Pemisah:**
  - `--border-subtle`: `#292929` (garis pembagi struktural yang tenang dan tidak mengganggu artwork)
  - `--border-control`: `#7C7C7C` (diambil dari `rgb(124, 124, 124)` pada spesifikasi shadow; memenuhi non-teks `>= 3:1` untuk input, tombol outline, dan kartu interaktif)
- **Teks:**
  - `--text-primary`: `#FFFFFF`
  - `--text-secondary`: `#B3B3B3`
- **Aksen & Indikator:**
  - `--voktra-accent`: `#0000EE` (default `Electric Blue`)
  - `--voktra-on-accent`: `#FFFFFF` (`9.40:1`)
  - `--voktra-accent-on-dark`: `#FFFFFF` (`18.73:1` di `#121212`, `21.00:1` di `#000000`)
- **Warna Semantik (khusus alert/kesalahan nyata):**
  - Error: `#FB7185` (latar gelap semitransparan + border semantik; teks `#FFFFFF` atau `#FB7185`)
  - Warning: `#FBBF24` (khusus mode mock dan validasi input)

## 5. Tipografi & Bahasa UI

- **Font Stack:** `SpotifyMixUI, CircularSp-Arab, CircularSp-Hebr, CircularSp-Cyrl, CircularSp-Grek, CircularSp-Deva, "Helvetica Neue", helvetica, arial, "Hiragino Sans", "Hiragino Kaku Gothic ProN", Meiryo, "MS Gothic", sans-serif`.
- **Performa font (R-40):** Tidak memuat file font eksternal pemblokir render di `<head>`. Apabila `SpotifyMixUI` tidak terpasang secara lokal, peramban langsung jatuh ke `Helvetica Neue` / `arial` / font sistem.
- **Angka:** `font-variant-numeric: tabular-nums` pada seluruh durasi lagu (`03:44`, `14:16`), indeks trek (`01`, `02`), jumlah trek, dan rasio kontras.
- **Bahasa UI (`lang="id"`):** Bahasa Indonesia konsisten dengan istilah domain musik universal (*Playlist, Album, Artist, Queue*). Tanpa karakter em dash (`—`) pada teks antarmuka.

## 6. Radius, Shadow, Spacing, & Anti-Nesting

- **Spacing (basis 4px):** `4, 8, 12, 16, 20, 24, 32, 36, 40, 48` (didefinisikan di `--space-1` sampai `--space-12`).
- **Hierarki Radius (R-11):**
  - `4px` (`--radius-sm`): thumbnail kecil, label pintasan `<kbd>`, dan bar indikator halus.
  - `8px` (`--radius-md`): kartu playlist/album, panel hero, modal dialog, cover artwork besar, baris trek.
  - `50px` (`--radius-lg`): wadah segmented tab pada Pustaka.
  - `500px` (`--radius-xl`): kolom pencarian utama di halaman Jelajah dan Quick Search.
  - `9999px` (`--radius-pill`): tombol CTA utama (`Putar Sekarang`, `Buat Playlist`, `Masuk Sekarang`, tombol Play bulat), chip filter kategori, swatch tema, dan avatar artis.
- **Shadow Inset (R-12):**
  - `--shadow-card` dan `--shadow-elevated`: `rgb(18, 18, 18) 0px 1px 0px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset`. Dipakai untuk menambatkan kartu dan modal ke kanvas tanpa efek melayang.
- **Glassmorphism (R-10):** Tidak dipakai (`dose = 0`). Seluruh panel utama (`LeftSidebar`, `RightContextPane`, `BottomPlayerDock`, `QuickSearchModal`) solid `#000000` agar kontras `#FFFFFF`/`#B3B3B3` selalu konsisten di seluruh piksel.
- **Anti-Nesting:** Daftar trek diletakkan langsung di atas kanvas `#121212` dengan pemisah baris `#292929`, tanpa kartu berborder berlapis di dalam kartu berborder.

## 7. Motion & Interaksi

- **Durasi:**
  - Cepat (`--motion-fast`: `100ms`): hover, perubahan warna ikon, dan fokus.
  - Dasar (`--motion-base`: `220ms`): transisi state tab, tombol aktif, dan ciut/buka sidebar.
  - Lambat (`--motion-slow`: `500ms`): kemunculan drawer navigasi dan overlay Theater Visualizer.
- **Kurva Easing:** `cubic-bezier(0.3, 0, 0, 1)` untuk seluruh interaksi agar masuk tegas dan berhenti halus.
- **Aksesibilitas Gerak:** Seluruh transisi dan animasi dimatikan ketika pengguna mengaktifkan `prefers-reduced-motion: reduce`.

## 8. Responsivitas & Aksesibilitas

- **Breakpoint Konten:**
  - `< 600px`: tumpukan satu kolom kompak, dock pemutar 2 baris agar kontrol utama tetap `>= 44x44px`, sidebar kiri menjadi slide-over drawer.
  - `>= 600px`: mengikuti breakpoint spesifikasi alpha untuk membuka grid 2 kolom (kartu playlist, album, artis, tema).
  - `>= 768px` (`md`): slider volume tampil dan padding diperluas ke skala 24-32px.
  - `>= 1024px` (`lg`): layout 3-pane desktop aktif (sidebar kiri + konten utama + panel Queue kanan) dengan grid 3 kolom.
- **Indikator Fokus (R-32):** Outline `2px solid #FFFFFF` dengan `outline-offset: 2px` pada seluruh elemen interaktif yang difokuskan lewat keyboard. Tanpa `outline: none` tanpa pengganti.
- **Target Sentuh (R-03):** Minimal `44x44px` (`min-h-11 min-w-11`) untuk setiap tombol, tautan aksi, dan kontrol playback dengan jarak aman antar target.
- **Semantik & Kursor (R-39):** Seluruh kontrol aktif memakai `<button>` / `<a href>` dengan `cursor: pointer`, kontrol nonaktif memakai `cursor: not-allowed`, ikon dekoratif memakai `aria-hidden="true"`, dan modal (`QuickSearchModal`, `TheaterVisualizerOverlay`) mengunci fokus (`Tab`/`Shift+Tab`), menutup dengan `Escape`, lalu mengembalikan fokus ke pemicu.
- **Dimensi Media (R-40):** Seluruh `<img>` di dalam `ArtworkFrame` memiliki dimensi `width`/`height` eksplisit dan rasio tetap; gambar Hero memuat eager dengan `fetchPriority="high"`.
