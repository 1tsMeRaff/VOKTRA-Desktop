# DESIGN.md (VOKTRA-Desktop)

Kontrak arah visual resmi untuk **VOKTRA-Desktop**. Seluruh perubahan UI merujuk pada dokumen ini dan difilter melalui aturan `antislop`.

## 1. Identitas & Design Read

- **Design Read:** Workstation audio web desktop bergaya minimalis gelap tingkat studio untuk pendengar musik daring (Audius Live) yang mengutamakan keterbacaan katalog, kejelasan kontrol playback, dan dominasi artwork.
- **Dial:**
  - `ENERGY`: **Low-Mid (1-2)**: tenang dan fokus pada sesi mendengarkan panjang tanpa ornamen neon atau orb ambient.
  - `RHYTHM`: **Dense Desktop / Relaxed Mobile (2)**: tata letak 3-pane pada desktop (`>= lg`), satu kolom dengan slide-over drawer pada layar kecil (`< lg`).
  - `MOTION`: **Snappy Functional (1-2)**: transisi 150-200ms `ease-out` hanya untuk respons state interaktif, tunduk pada `prefers-reduced-motion: reduce`, tanpa animasi dekoratif berulang.

## 2. Dark Mode Permanen (Keputusan Brand)

- **Canvas:** `#09090B`
- **Elevated / Panel:** `#121216`
- **Control Surface:** `#18181D`
- **Alasan:** Dark mode dipilih secara sadar untuk kenyamanan sesi mendengarkan jangka panjang (listening room), meredam silau, dan membiarkan warna cover artwork menjadi fokus utama tanpa kompetisi latar terang.

## 3. Sistem Warna & Single-Accent Discipline

- **Satu aksen aktif per view** mengikuti variabel CSS `--voktra-accent` dan `--voktra-on-accent` (dipilih pengguna di Pengaturan: Glacier Cyan `#22D3EE`, Rose Crimson `#FB7185`, Studio Amber `#FBBF24`, atau Monochrome Silver `#E4E4E7`).
- **Warna semantik** (error `#FB7185`, warning `#FBBF24`) hanya muncul saat ada alert/kesalahan nyata, bukan sebagai dekorasi permanen.
- **Standar Kontras Wajib (WCAG 2.1 AA, diverifikasi `contrast-check.py`):**
  - Teks sekunder dan placeholder minimal `>= 4.5:1` (`#A1A1AA` di `#18181D` = `6.90:1`, `#121216` = `7.29:1`, `#09090B` = `7.76:1`). Dilarang menggunakan opacity seperti `/60` pada teks atau placeholder.
  - Border kontrol interaktif (input, tombol outline, search box) menggunakan `--border-control: #6B6B76` (`3.36:1` di `#18181D`, `3.55:1` di `#121216`, `3.78:1` di `#09090B`, semua `>= 3:1`).
  - Garis pemisah struktural non-interaktif tetap menggunakan `rgba(255, 255, 255, 0.08)` agar tenang dan tidak berisik.
  - Teks di atas warna aksen terang wajib menggunakan `#09090B` (`>= 7.39:1`).

## 4. Tipografi & Bahasa UI

- **Font Utama:** `Plus Jakarta Sans` (dimuat via Google Fonts; fallback `"Inter", system-ui, -apple-system, sans-serif`) dengan `font-variant-numeric: tabular-nums` untuk durasi lagu (`03:44`, `14:16`) dan kerning heading `-0.025em`.
- **Bahasa UI (`lang="id"`):** Bahasa Indonesia konsisten untuk navigasi, judul bagian, tombol, placeholder, dan pesan sistem (`Jelajah`, `Pustaka & Playlist`, `Pengaturan`, `Lagu Populer`, `Playlist Pilihan`, `Queue Aktif`). Istilah domain musik universal (*Playlist, Album, Artist, Queue*) dipertahankan secara konsisten.

## 5. Ikonografi

- Menggunakan **`lucide-react`** secara seragam (`strokeWidth` default tipis/sedang, `aria-hidden="true"` pada ikon dekoratif di dalam tombol berlabel) karena menjaga ukuran bundle tetap ringan, konsistensi geometri kontrol playback, dan kejelasan bentuk pada ukuran 16-20px.

## 6. Radius, Glassmorphism, Shadow, & Anti-Nesting

- **Hierarki Radius:**
  - `rounded-lg` (8-10px): panel utama, kartu playlist/album, dialog modal.
  - `rounded-md` (6-8px): input, tombol aksi kotak, item navigasi, baris trek, tombol kembali.
  - `rounded-full`: khusus tombol Play bulat utama, avatar artis, swatch tema, dan pill status kecil.
- **Glassmorphism Dose Cap (maksimal 2 permukaan):**
  - Hanya pada `BottomPlayerDock` dan dialog `QuickSearchModal`.
  - Header atas dan `TheaterVisualizerOverlay` menggunakan latar solid/semi-solid tanpa `backdrop-filter`.
- **Anti-Nesting & Shadow:**
  - Maksimal 1 lapis border per kartu/panel. Hindari border ganda pada artwork/box di dalam kartu berborder.
  - Hindari `shadow-xl`/`shadow-2xl` berulang pada elemen statis; elevasi shadow dicadangkan hanya untuk overlay/popover mengambang.
  - Tanpa orb radial `blur-3xl` dekoratif dan tanpa eyebrow `StatusPill` kapsul yang menduplikasi judul `<h1>`.

## 7. Aksesibilitas & Responsivitas

- Target sentuh minimum **`44x44px`** (`min-h-11 min-w-11`) untuk semua tombol ikon interaktif dengan jarak aman antar tombol.
- `h-dvh` pada shell utama agar aman terhadap browser chrome di ponsel.
- Sidebar kiri berubah menjadi slide-over drawer pada `< lg`, dan panel kanan (`Queue`) tertutup default pada `< lg` sehingga nol horizontal overflow di `375x812` dan `390x844`.
- Modal (`QuickSearchModal`, `TheaterVisualizerOverlay`) mengunci fokus (`Tab`/`Shift+Tab`), menutup dengan `Escape` global (`window`), dan mengembalikan fokus ke pemicu.
- Gambar Hero Featured Track memuat eager dengan `fetchPriority="high"` dan dimensi intrinsik `width`/`height`.
