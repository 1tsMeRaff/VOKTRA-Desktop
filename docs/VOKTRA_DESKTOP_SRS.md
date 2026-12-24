# Software Requirements Specification (SRS) — VOKTRA-Desktop

**Standar Acuan:** Adaptasi IEEE Std 830-1998  
**Versi Dokumen:** 1.1  
**Tanggal:** 22 Desember 2026  
**Produk:** **VOKTRA-Desktop**: *"Stream Beyond the Signal."* (Web Desktop Client)  
**Ekosistem Acuan:** Selaras dengan [VOKTRA SRS v2.1](../../VOKTRA/docs/VOKTRA_SRS.md) & [Analisa Transformasi](ANALYSIS_VOKTRA_MOBILE_TO_DESKTOP.md)  
**Dokumen Terkait:** [DESIGN.md](../DESIGN.md) | [Software Design Document (SDD)](VOKTRA_DESKTOP_SDD.md) | [Pilihan Tech Stack](TECH_STACK_OPTIONS.md)  

---

## Riwayat Revisi Dokumen

**Tabel 0.1 — Riwayat Revisi Dokumen SRS VOKTRA-Desktop**

| Versi | Tanggal | Penulis | Ringkasan Perubahan |
| :--- | :--- | :--- | :--- |
| 1.0 | 17 Desember 2026 | Tim VOKTRA | Rilis awal SRS VOKTRA-Desktop: paritas penuh kebutuhan VOKTRA Mobile (`FR-01`–`FR-15`) ditambah kebutuhan khusus Web Desktop (`FR-16`–`FR-21`, `NFR-01`–`NFR-10`, `UC-01`–`UC-06`). |
| 1.1 | 22 Desember 2026 | Tim VOKTRA | Menyelaraskan identitas visual, `FR-14`, `FR-18`, `UC-06`, `NFR-03`, `NFR-06`, `NFR-08`, dan §6.1 ke spesifikasi alpha Spotify yang terdokumentasi di [DESIGN.md](../DESIGN.md). |

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Dokumen *Software Requirements Specification* (SRS) ini mendefinisikan secara lengkap, terukur, dan bebas ambiguitas seluruh kebutuhan fungsional, kebutuhan non-fungsional, batasan operasional, serta antarmuka eksternal untuk aplikasi pemutar musik *online streaming* **VOKTRA-Desktop** berbasis Web Browser. Dokumen ini berfokus pada **apa (*what*) yang harus dilakukan sistem** secara independen dari detail kode, serta menjadi kontrak acuan bagi perancangan ([VOKTRA_DESKTOP_SDD.md](VOKTRA_DESKTOP_SDD.md)) dan pengujian penerimaan sistem.

### 1.2 Ruang Lingkup Produk
**VOKTRA-Desktop** adalah aplikasi web klien pemutar musik digital berbasis *streaming* daring yang dioptimalkan untuk peramban web modern di komputer desktop/laptop (**Windows 10/11**, **macOS**, dan **Linux**). Aplikasi ini merupakan pasangan ekosistem dari aplikasi mobile VOKTRA dan terhubung ke layanan backend serta penyimpanan media yang sama.

Aplikasi memungkinkan pengguna mendaftar dan masuk akun, menjelajahi katalog musik (*Trending*, *Rilis Terbaru*, *Riwayat Putar*), mencari lagu/artis/album secara waktu nyata dengan filter genre, memutar audio daring secara persisten lintas navigasi halaman, mengatur volume, menggunakan pintasan keyboard global, mengelola antrean dan playlist melalui *drag-and-drop* maupun *context menu* klik-kanan, mengontrol pemutaran melalui tombol media sistem operasi (*Media Session API*), serta mengganti tema aksen antarmuka.

Identitas visual **VOKTRA-Desktop** mengikuti spesifikasi alpha Spotify ([DESIGN.md](../DESIGN.md)): estetika gelap nokturnal dengan kanvas `#121212`, permukaan `#000000`, garis pemisah tipis `#292929`, cincin inset kontrol `#7C7C7C`, tipografi `SpotifyMixUI`, serta biru elektrik `#0000EE` khusus untuk tombol CTA solid dengan teks `#FFFFFF`.

### 1.3 Identitas & Filosofi Penamaan
- **Nama & Tagline Resmi:** **VOKTRA-Desktop** — *"Stream Beyond the Signal."*
- **Filosofi:** Menggabungkan morfem **Vox** (vokal/suara), **Track** (trek musik), dan **Transmisi** (aliran data daring) dalam format aplikasi desktop produktif tanpa kehilangan energi visual bersudut tajam (`V-K-T-R-A`).

### 1.4 Definisi, Akronim, dan Singkatan

**Tabel 1.1 — Glosarium Istilah dan Akronim**

| Istilah / Akronim | Penjelasan |
| :--- | :--- |
| **SRS / SDD** | *Software Requirements Specification* (IEEE 830) / *Software Design Document* (IEEE 1016). |
| **TTFA** | *Time to First Audio* — Selang waktu sejak pengguna memilih lagu hingga suara pertama terdengar. |
| **SMTC / MPRIS** | *System Media Transport Controls* (Windows) / *Media Player Remote Interfacing Specification* (Linux) — Overlay kontrol media OS desktop. |
| **Media Session API** | Standar W3C browser (`navigator.mediaSession`) untuk menampilkan metadata lagu dan menerima tombol media keyboard/OS. |
| **Web Audio API** | API browser untuk memproses sinyal audio dan mengekstrak frekuensi spektrum (`AnalyserNode`) secara *real-time*. |
| **BroadcastChannel** | API browser untuk komunikasi pesan antar-tab pada *origin* yang sama. |
| **CORS** | *Cross-Origin Resource Sharing* — Kebijakan keamanan browser untuk akses API dan media lintas domain. |
| **BFF** | *Backend-for-Frontend* — Lapisan perantara opsional untuk mengelola sesi cookie `HttpOnly` secara aman di web. |
| **WCAG 2.1 AA** | Standar aksesibilitas kontras visual minimum (`4,5:1` teks normal, `3:1` teks besar) dan navigasi keyboard penuh. |

### 1.5 Batasan Sistem Versi 1.0
1. **Ketergantungan Jaringan:** Pemutaran audio memerlukan koneksi internet aktif (kecuali pada Mode Demo lokal untuk pengujian UI/UX); fitur unduh lagu terenkripsi untuk pemutaran *offline* berada di luar cakupan (*Won't Have* v1.0).
2. **Target Viewport & Browser:** Dioptimalkan untuk viewport desktop (`>= 1280×720` hingga `1920×1080+`, minimum desktop `1024px`, mode compact `768–1023px`) pada browser modern berbasis Chromium (Chrome/Edge 120+), Firefox 120+, dan Safari 17+.
3. **Pemisahan Modul Administrasi:** Pengelolaan data katalog oleh Admin Konten (unggah audio, metadata artis/album/trek) dilakukan di luar antarmuka aplikasi pengguna akhir (*Listener*).
4. **Batasan Duplikasi Playlist:** Satu playlist pribadi tidak memuat trek yang sama lebih dari satu kali pada versi 1.0.
5. **Kebijakan Autoplay Browser:** Browser modern memblokir pemutaran audio otomatis sebelum ada interaksi pengguna (*user gesture*). Pemulihan sesi antrean saat *refresh* halaman menampilkan status siap putar (*Paused*) hingga pengguna menekan *Play* atau `Space`.

---

## 2. Deskripsi Umum Sistem

### 2.1 Perspektif Produk
**VOKTRA-Desktop** beroperasi sebagai aplikasi klien Web Desktop dalam ekosistem layanan musik 3-Tier VOKTRA:
1. **Aplikasi Klien Web Desktop (Browser):** Menyajikan antarmuka 3-pane, mengelola sesi web secara aman, melakukan eksplorasi katalog, mengendalikan HTML5 Audio + Web Audio API visualizer, mengintegrasikan `Media Session API`, serta mengoordinasikan antar-tab via `BroadcastChannel`.
2. **Layanan Backend VOKTRA (`/api/v1`):** Layanan REST API bersama (dipakai oleh klien Mobile & Web Desktop) untuk autentikasi, rotasi token, katalog, playlist, favorit, riwayat putar, serta penerbitan *Signed CDN URL*.
3. **Penyimpanan Media Eksternal (Object Storage + CDN):** Menyajikan berkas audio (*HTTP Range Request `206 Partial Content`*) dan sampul album dengan header CORS aktif.

### 2.2 Karakteristik Pengguna (Aktor) & Hak Akses

**Tabel 2.1 — Klasifikasi Aktor dan Hak Akses Sistem**

| Aktor | Profil Pengguna | Hak Akses & Kapabilitas Utama |
| :--- | :--- | :--- |
| **Guest** | Pengunjung web yang belum memiliki sesi login aktif. | Mengakses layar autentikasi (`/login`, `/register`), mendaftar akun baru, atau masuk ke aplikasi (serta Mode Demo jika dikonfigurasi). Tidak dapat mengakses katalog server sebelum terautentikasi. |
| **Listener (User)** | Pengguna terautentikasi di desktop/laptop yang mendengarkan musik sambil bekerja atau berselancar web. | Mengakses seluruh fitur katalog, pencarian cepat (`Ctrl+K`), kontrol pemutar & volume, visualizer Theater Mode, pintasan keyboard, *context menu* klik-kanan, *drag-and-drop* playlist/queue, kontrol media OS, favorit, riwayat, profil, serta tema aksen. |
| **Admin Konten** | Pengelola katalog dan penyimpanan media (di luar UI Listener). | Mengunggah berkas audio/sampul ke Object Storage dan mengelola data master di PostgreSQL. |

### 2.3 Asumsi dan Ketergantungan
- Perangkat desktop pengguna memiliki keluaran audio aktif dan menjalankan browser modern dengan JavaScript serta Web Audio API aktif.
- Layanan backend `/api/v1` dan CDN media (Cloudflare R2) mengizinkan *origin* VOKTRA-Desktop melalui konfigurasi CORS yang tepat.
- Jam sistem pada perangkat dan server tersinkronisasi untuk validasi masa berlaku JWT dan *Signed CDN URL*.

---

## 3. Spesifikasi Kebutuhan Fungsional (Functional Requirements)

VOKTRA-Desktop mencakup **21 kebutuhan fungsional (`FR-01` s.d. `FR-21`)**: `FR-01`–`FR-15` menjamin paritas penuh dengan VOKTRA Mobile, sedangkan `FR-16`–`FR-21` mendefinisikan kapabilitas khusus Web Desktop.

**Tabel 3.1 — Spesifikasi Kebutuhan Fungsional VOKTRA-Desktop (FR-01 s.d. FR-21)**

| Kode | Modul | Deskripsi Kebutuhan Fungsional | Prioritas | Kriteria Penerimaan & Aturan Batas |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Autentikasi | Pengguna dapat mendaftarkan akun baru menggunakan `username`, `email`, dan kata sandi. | Must Have | `username` `3–30` karakter (`a–z`, `A–Z`, `0–9`, `_`); `email` valid maks `120` karakter; sandi `8–72` karakter (kombinasi huruf dan angka); akun duplikat ditolak dengan pesan error spesifik (`409`). |
| **FR-02** | Autentikasi | Pengguna dapat masuk (*login*), memperbarui sesi otomatis (*silent refresh*), dan keluar (*logout*). | Must Have | Sesi bertahan saat *refresh* tab selama *refresh token* sah; *single-flight refresh* berjalan transparan saat `401`; percobaan login dibatasi (*rate limit*); logout mencabut sesi server dan mengarahkan ke `/login`. |
| **FR-03** | Eksplorasi | Sistem menampilkan halaman Beranda (*Home*) berisi *Trending*, *Rilis Terbaru*, dan *Riwayat Putar*. | Must Have | Masing-masing bagian menampilkan `10–20` item dalam tata letak grid/tabel desktop dengan *skeleton loading*; bila *Riwayat Putar* kosong, bagian tersebut disembunyikan atau menampilkan ajakan putar pertama. |
| **FR-04** | Pencarian | Pengguna dapat mencari lagu, artis, atau album secara waktu nyata dengan filter tipe & genre. | Must Have | Pencarian *debounced* `350–500 ms` minimal `2` karakter (atau langsung saat `Enter`); saat input kosong ditampilkan chip genre cepat; mendukung filter tab `All`/`Track`/`Artist`/`Album` serta status kosong informatif. |
| **FR-05** | Detail Katalog | Pengguna dapat membuka halaman detail artis dan album beserta metadata lengkap dan daftar trek. | Must Have | Menampilkan sampul/foto resolusi tinggi, bio/tahun/tanggal rilis, tabel trek bernomor, tombol *Play All*, serta tautan klik antar-artis dan antar-album. |
| **FR-06** | Pemutar Audio | Pengguna dapat memutar (*play*), menjeda (*pause*), dan menggeser posisi durasi (*seek*) pada audio streaming. | Must Have | Audio mengalir progresif (*HTTP Range*); indikator *buffering* tampil saat memuat; *seek bar* nonaktif hingga durasi (`> 0 ms`) terdeteksi valid; progres waktu sinkron dengan `HTMLAudioElement`. |
| **FR-07** | Kontrol Trek | Pengguna dapat berpindah ke lagu berikutnya (*Next*), sebelumnya (*Previous*), serta mengatur *Shuffle* dan *Repeat* (`Off`/`One`/`All`). | Must Have | Menekan *Previous* pada posisi `> 3 detik` mengulang lagu aktif ke `00:00`, sedangkan pada `<= 3 detik` berpindah ke lagu sebelumnya; *Shuffle* & *Repeat* mengubah alur antrean secara akurat. |
| **FR-08** | Antrean (*Queue*) | Pengguna dapat melihat panel antrean aktif, menambah lagu ke antrean, menghapus item, dan mengatur ulang urutan (*reorder*). | Must Have | Mengetuk lagu dari daftar membentuk antrean baru dari konteks daftar tersebut; *Add to Queue* menyisipkan lagu tanpa memutus pemutaran aktif; *drag-reorder* dan hapus item langsung memperbarui urutan putar berikutnya. |
| **FR-09** | Player Bar & Theater Mode | Aplikasi menampilkan bilah pemutar (*Persistent Player Bar*) di bagian bawah seluruh layar terautentikasi, serta mode *Now Playing / Theater* dengan visualizer spektrum. | Must Have | Player Bar menetap saat pengguna berpindah rute (`/home`, `/search`, `/artists/:id`, `/playlists/:id`); klik sampul/tombol ekspansi membuka tampilan *Theater Mode* dengan visualizer spektrum reaktif. |
| **FR-10** | *(Diselaraskan ke FR-09 & FR-19)* | Ketersediaan kontrol persisten di layar dan di luar jendela aplikasi (overlay media OS). | Must Have | Pada desktop, peran *Mini Player* digantikan oleh *Bottom Persistent Player Bar* (`FR-09`) dan *OS Media Overlay* (`FR-19`). |
| **FR-11** | Pustaka Favorit | Pengguna dapat menandai suka (*Like/Unlike*) pada lagu dan melihat daftar *Lagu Disukai*. | Must Have | Status `is_liked` selalu sinkron secara *real-time* antara Player Bar, Home, Search, Detail, Playlist, dan halaman *Liked Tracks*. |
| **FR-12** | Playlist | Pengguna dapat membuat playlist, melihat detail, mengubah judul/deskripsi, menghapus playlist, menambah/menghapus lagu, dan mengubah urutan lagu. | Must Have | Judul `1–100` karakter, deskripsi maks `500` karakter; playlist baru boleh kosong (`0` lagu); duplikasi lagu di playlist yang sama ditolak (`409`); menghapus lagu yang sedang diputar tidak memutus audio aktif. |
| **FR-13** | Riwayat Putar | Sistem mencatat riwayat putar pengguna dan menaikkan statistik putar saat akumulasi waktu dengar aktual mencapai `>= 30 detik`. | Should Have | Melompati (*seek*) langsung ke detik > 30 tanpa mendengar 30 detik aktual tidak memicu pencatatan; satu sesi putar trek tercatat maksimal 1 kali dengan `client_play_id` (UUID v4) idempoten. |
| **FR-14** | Personalisasi Tema | Pengguna dapat mengganti aksen tema dari default **Electric Blue** (`#0000EE` / `#FFFFFF`) ke **Glacier Cyan** (`#22D3EE`), **Rose Crimson** (`#FB7185`), **Studio Amber** (`#FBBF24`), atau **Monochrome Silver** (`#E4E4E7`) di `/settings`. | Could Have | Perubahan aksen berlaku seketika melalui token CSS `--voktra-accent`, `--voktra-on-accent`, dan `--voktra-accent-on-dark`; seluruh tema divalidasi `ThemeRegistry` wajib memenuhi kontras `>= 4,5:1`. |
| **FR-15** | Profil & Preferensi | Pengguna dapat melihat informasi profil akun (`username`, `email`, tema aktif) dan keluar akun. | Should Have | Data profil sesuai akun aktif; preferensi tema saat login di browser baru mengikuti data profil server. |
| **FR-16** | Kontrol Volume Desktop | Pengguna dapat mengatur tingkat volume audio (`0%–100%`) dan mengaktifkan/mematikan *Mute*. | Must Have | Perubahan volume memengaruhi audio secara instan; nilai volume dan status *mute* tersimpan di `localStorage` antar sesi browser; tombol *Mute* memulihkan level volume sebelumnya saat dibuka kembali. |
| **FR-17** | Pintasan Keyboard | Pengguna dapat mengendalikan pemutar, pencarian cepat, dan navigasi menggunakan pintasan keyboard global. | Should Have | Pintasan tidak aktif saat fokus berada di dalam kolom teks (`<input>`, `<textarea>`); mencakup `Space` (Play/Pause), `Ctrl+K` atau `/` (fokus Search), `ArrowLeft`/`ArrowRight` (Seek ±5s), `Shift+N`/`Shift+P` (Next/Prev), `M` (Mute), `L` (Like), `Q` (Queue Panel), `F` (Theater Mode), dan `?` (Bantuan Shortcut). |
| **FR-18** | Menu Playlist & Drag-and-Drop | Pengguna dapat menambahkan lagu ke playlist melalui menu aksi (`AddToPlaylistButton`) serta menyeret (*drag-and-drop*) lagu untuk reorder di dalam halaman detail playlist. | Should Have | Menu aksi menampilkan opsi playlist yang tersedia; *drag-and-drop* selalu disertai alternatif keyboard (tombol Move Up/Down) demi aksesibilitas. |
| **FR-19** | Web Media Session OS | Browser mengirimkan metadata lagu aktif dan menerima perintah kontrol media dari OS desktop & tombol media keyboard. | Must Have | Menggunakan `navigator.mediaSession` untuk menampilkan judul, artis, album, sampul, serta menangani aksi `play`, `pause`, `previoustrack`, `nexttrack`, dan `seekto` dari Windows SMTC / macOS / Linux MPRIS. |
| **FR-20** | Koordinasi Multi-Tab | Sistem mencegah dua tab VOKTRA memutar audio bersamaan dan menyinkronkan perubahan tema/favorit antar tab. | Should Have | Saat tab B menekan *Play*, tab A otomatis menjeda audio melalui `BroadcastChannel`; perubahan tema atau status *Like* pada satu tab langsung tersinkron ke tab lain yang terbuka. |
| **FR-21** | Mode Demo Lokal | Aplikasi dapat berjalan mandiri menggunakan katalog demo lokal saat `API_BASE_URL` tidak disetel atau mode demo diaktifkan. | Should Have | Menampilkan banner non-intrusif `"DEMO MODE — KATALOG LOKAL"` sehingga seluruh UI, pencarian, playlist, dan antrean dapat dievaluasi tanpa backend aktif. |

---

## 4. Skenario Use Case Utama

### UC-01 — Registrasi & Autentikasi Pengguna Web
- **Aktor:** Guest
- **Alur Utama:** Pengguna membuka URL VOKTRA-Desktop, mendaftar (`username`, `email`, `password`) atau login, sistem memvalidasi input, menyimpan sesi secara aman, memuat preferensi tema dari server, dan menampilkan 3-Pane App Shell di rute `/home`.
- **Alur Alternatif:** Input tidak valid atau akun duplikat (`409`) → pesan validasi tampil jelas di bawah field terkait tanpa *reload* halaman.

### UC-02 — Streaming Audio, Volume, Visualizer & OS Media Control
- **Aktor:** Listener
- **Alur Utama:**
  1. Pengguna mengklik baris lagu atau menekan *Play All* pada Home/Search/Detail/Playlist.
  2. *Persistent Player Bar* memunculkan indikator *loading* hingga streaming *HTTP Range* siap (`TTFA <= 1,5s`).
  3. Pengguna dapat mengatur slider volume, menekan `Space` untuk Play/Pause, menekan `F` untuk membuka *Theater Mode* dengan visualizer spektrum Web Audio API, serta mengontrol lagu dari overlay media Windows/macOS/Linux saat jendela browser diminimalkan.
  4. Setelah akumulasi putar aktual `>= 30 detik`, sistem mencatat riwayat ke `POST /tracks/{id}/play`.
- **Alur Alternatif:** Tab kedua mulai memutar lagu → tab pertama otomatis *pause* via `BroadcastChannel` (`FR-20`).

### UC-03 — Pencarian Cepat (`Ctrl+K`), Filter & Detail Katalog
- **Aktor:** Listener
- **Alur Utama:** Pengguna menekan `Ctrl+K` (atau `/`), kursor langsung fokus ke kotak pencarian, mengetik kata kunci (`>= 2` karakter) atau memilih chip genre, lalu mengklik Artis atau Album untuk membuka halaman detail berkolom penuh.

### UC-04 — Kurasi Playlist via Drag-and-Drop & Context Menu
- **Aktor:** Listener
- **Alur Utama:**
  1. Pengguna mengklik-kanan sebuah lagu dan memilih *Tambah ke Playlist*, atau menyeret baris lagu langsung ke nama playlist di *Left Sidebar*.
  2. Pada halaman detail playlist, pengguna menyeret (*drag-reorder*) baris lagu untuk mengubah urutan; sistem mengirim `PATCH /playlists/{id}/tracks` secara transaksional.

### UC-05 — Pengelolaan Antrean pada Right Dockable Panel
- **Aktor:** Listener
- **Alur Utama:** Pengguna menekan `Q` atau ikon antrean untuk membuka *Right Queue Panel* berdampingan dengan katalog utama, lalu menambahkan, menghapus, atau menggeser urutan lagu berikutnya tanpa memutus lagu yang sedang diputar.

### UC-06 — Personalisasi Tema & Profil Akun
- **Aktor:** Listener
- **Alur Utama:** Pengguna membuka halaman `/settings` dan memilih salah satu dari 5 tema aksen terverifikasi (`Electric Blue`, `Glacier Cyan`, `Rose Crimson`, `Studio Amber`, `Monochrome Silver`); token CSS berubah instan.

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)

**Tabel 5.1 — Spesifikasi Kebutuhan Non-Fungsional VOKTRA-Desktop (NFR-01 s.d. NFR-10)**

| Kode | Kategori | Spesifikasi & Target Metrik Terukur | Metode Verifikasi |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Performa Audio | Waktu tunggu mulai putar (*TTFA*) maksimal **1,5 detik** pada koneksi `>= 10 Mbps` dengan dukungan *HTTP Range (`206 Partial Content`)*. | Pengukuran timestamp di DevTools Network & Audio Event (`play` → `playing`). |
| **NFR-02** | Performa UI & Web Vitals | Animasi transisi, scroll tabel, dan visualizer berjalan stabil pada **60 FPS** (`< 16,6 ms/frame`). Core Web Vitals: `LCP <= 2,5s`, `INP <= 200ms`, `CLS <= 0,1`. | Chrome DevTools Performance Profiler & Lighthouse Audit. |
| **NFR-03** | Aksesibilitas & Kontras Visual | Rasio kontras minimum **4,5:1** (teks normal, WCAG 2.1 AA) dan **3:1** (komponen non-teks). `#FFFFFF` di `#000000` (`21,00:1`) / `#121212` (`18,73:1`), `#B3B3B3` di `#000000` (`10,02:1`) / `#121212` (`8,93:1`), `#FFFFFF` di `#0000EE` (`9,40:1`), `#7C7C7C` border kontrol (`>= 4,49:1`). `#0000EE` dilarang dipakai sebagai teks/ikon langsung di latar gelap (`1,99:1` / `2,23:1`). Navigasi keyboard penuh (`Tab`, `Escape`, focus outline `2px solid #FFFFFF`) dan menghormati `prefers-reduced-motion`. | Audit matematis kontras + pengujian otomatis `ThemeRegistry` & verifikasi keyboard di Playwright. |
| **NFR-04** | Keamanan Web | Seluruh komunikasi via HTTPS/TLS 1.2+; kata sandi di-hash server (`Argon2id`/`Bcrypt`); `access_token` hanya di memori RAM; `refresh_token` di `HttpOnly` Cookie (mode BFF/Cookie) atau *session-scoped* dengan CSP ketat anti-XSS (`script-src 'self'`). | Inspeksi DevTools Storage/Network & audit header keamanan CSP. |
| **NFR-05** | Keandalan & Toleransi Gangguan | Menangani kondisi offline (`navigator.onLine`), *timeout*, `403` Signed URL expired (auto-refresh `GET /tracks/{id}`), `404` audio rusak (skip aman), serta *Browser Autoplay Policy* tanpa crash, disertai banner `"SIGNAL LOST — MENUNGGU KONEKSI"` dan `PendingPlayQueue` (maks 24 jam). | Simulasi DevTools Offline, injeksi respons `403`/`404`, dan uji reload tab saat memutar. |
| **NFR-06** | Efisiensi Memori & Aset | Gambar sampul memakai dimensi eksplisit (`width`/`height`) dengan `loading="lazy"` (kecuali hero `fetchPriority="high"`); keluarga font `SpotifyMixUI` menggunakan fallback sistem multibahasa tanpa request Google Fonts eksternal pemblokir render. | Inspeksi `index.html`, ukuran bundle Vite, dan pemantauan DevTools. |
| **NFR-07** | Kompatibilitas Browser & OS | Berjalan penuh pada Chrome 120+, Edge 120+, Firefox 120+, dan Safari 17+ di Windows 10/11, macOS, serta Linux. | Uji lintas browser (Playwright Chromium, Firefox, WebKit). |
| **NFR-08** | Responsivitas Layar & Mobile | Tata letak adaptif tanpa *horizontal overflow* pada `1440×900`, `1024×768` (3-pane penuh), `768×900` (dock 3 kolom & drawer), `600×900` (breakpoint spesifikasi alpha Spotify, grid 2 kolom), hingga `375×812` (satu kolom dengan target sentuh `>= 44×44px`). | Uji responsive viewport di Playwright (`scrollWidth === innerWidth`). |
| **NFR-09** | Interoperabilitas Ekosistem | 100% kompatibel dengan kontrak REST API `/api/v1` (24 operasi) dan 9 tabel PostgreSQL bersama klien Mobile VOKTRA. | Uji integrasi skema DTO & skenario lintas perangkat (like/playlist di web tampil di mobile). |
| **NFR-10** | Maintainability & Testability | Kode ditulis dengan TypeScript `strict: true`, arsitektur *Feature-First*, dan cakupan uji unit/integrasi otomatis pada logika audio, auth interceptor, serta komponen kritis. | Eksekusi `tsc --noEmit`, linter, unit test, dan E2E test di CI/lokal. |

---

## 6. Kebutuhan Antarmuka Eksternal

### 6.1 Antarmuka Pengguna (User Interface)
- Menggunakan pola **3-Pane Desktop App Shell** dengan *Bottom Persistent Player Dock* (`min-h-[88px]`) dan *Left Navigation Sidebar* (`244px` / `76px` collapsed).
- Menerapkan bahasa visual nokturnal minimalis spesifikasi alpha Spotify sesuai [DESIGN.md](../DESIGN.md) (`#121212`, `#000000`, `#292929`, `#7C7C7C`, `#FFFFFF`, `#B3B3B3`, `#0000EE`) dengan hierarki radius `4/8/50/500/9999px` dan tanpa glassmorphism.

### 6.2 Antarmuka Perangkat Keras & OS Desktop
- Integrasi keluaran audio sistem operasi melalui browser serta kontrol tombol media fisik keyboard/headset (`Play/Pause`, `Next`, `Previous`) melalui **W3C Media Session API**.

### 6.3 Antarmuka Perangkat Lunak & Komunikasi
- Komunikasi REST API melalui HTTPS dengan format `application/json; charset=utf-8` (`ApiResponse<T>`).
- Komunikasi streaming audio melalui HTTPS *HTTP Range Request* ke CDN Object Storage dengan header CORS aktif (`Access-Control-Allow-Origin` & `Access-Control-Expose-Headers: Content-Range, Accept-Ranges`).

---

## 7. Matriks Ketertelusuran SRS (Coverage Matrix)

**Tabel 7.1 — Matriks Ketertelusuran Kebutuhan SRS ke SDD & Pengujian**

| Domain Kebutuhan | Kode SRS Terkait | Cakupan Modul Perancangan (SDD) | ID Kasus Uji Target |
| :--- | :--- | :--- | :--- |
| Autentikasi, Sesi & Keamanan Web | `FR-01`, `FR-02`, `FR-15`, `NFR-04` | SDD Bab 1.2 (`ADR-W02`), Bab 2.3 (Token Storage), Bab 4.2–4.3 | `TC-W01`, `TC-W11` |
| Eksplorasi, Pencarian (`Ctrl+K`) & Detail | `FR-03`, `FR-04`, `FR-05` | SDD Bab 3.3 (Home, Search, Artist/Album Detail), Bab 3.4 (Shortcuts) | `TC-W02`, `TC-W09` |
| Audio Engine, Volume, Theater & Media Session | `FR-06`, `FR-07`, `FR-09`, `FR-16`, `FR-19`, `NFR-01` | SDD Bab 1.4 (`VoktraWebAudioEngine`), Bab 3.3 (Player Bar & Theater), Bab 4.1 | `TC-W03`, `TC-W04` |
| Antrean, Context Menu, Drag-and-Drop & Playlist | `FR-08`, `FR-11`, `FR-12`, `FR-18` | SDD Bab 2.1 (API Contract), Bab 3.3 (Queue Panel, Playlist Detail), Bab 3.4 | `TC-W05`, `TC-W10` |
| Riwayat Putar 30s, Multi-Tab & Mode Demo | `FR-13`, `FR-20`, `FR-21` | SDD Bab 1.2 (`ADR-W07`, `ADR-W08`), Bab 1.4 (`BroadcastChannel`), Bab 4.1 | `TC-W06`, `TC-W14`, `TC-W16` |
| UI Kinetik, Tema, Aksesibilitas, Offline & Responsivitas | `FR-14`, `FR-17`, `NFR-02`, `NFR-03`, `NFR-05`–`NFR-10` | SDD Bab 3.1–3.2 (Token CSS & WCAG), Bab 4.2 (Offline & Autoplay), Bab 4.4 | `TC-W07`, `TC-W08`, `TC-W12`, `TC-W13`, `TC-W15` |
