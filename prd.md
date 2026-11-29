# PRD: AnimasiKu — AI Voice-to-Motion Video Generator
Dokumen Spesifikasi Produk Resmi (ZettBOT Blueprint v1.0)

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)
================================================================================

## 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** **AnimasiKu**
- **Masalah yang Diselesaikan:** Kreator konten (TikTok, Instagram Reels, YouTube Shorts, WhatsApp Status) sering kesulitan membuat video vertikal 9:16 (1080×1920) yang menarik karena proses editing video, animasi 3D, sinkronisasi subtitle kata-per-kata, dan desain grafis memakan waktu lama serta membutuhkan spesifikasi perangkat lunak editing yang rumit.
- **Solusi:** Aplikasi web **AI Voice-to-Motion Video Generator** berbasis browser yang mengubah rekaman suara, file audio, atau video narasi (durasi 3 detik – 5 menit) menjadi video animasi 3D & Motion Graphic hingga 60 FPS secara langsung di browser pengguna (Client-Side WebCodecs + Three.js/Canvas 2D), tanpa registrasi akun (sistem voucher prabayar tanpa password) dan tanpa penyimpanan media di server (*zero server-side media storage*).
- **Guardrail Mutlak:** Seluruh rute, tombol, dan teks 100% didedikasikan untuk AnimasiKu (Voice-to-Motion Video Generator). Dilarang menampilkan alat AI tidak relevan seperti ChatGPT, Midjourney, DALL-E, Sora, atau generator gambar AI terpisah.

## 2. Peran Pengguna (User Roles)
1. **Pengunjung / Kreator (Tanpa Akun):**
   - Menjelajahi Landing Page, menyaring 12 tema video, menonton pratinjau interaktif live di galeri, serta mengecek harga paket voucher.
   - Membeli voucher prabayar via Midtrans Snap QRIS atau memasukkan kode voucher `PG-XXXXX-XXXXX` di Workspace Playground.
   - Merekam suara / mengunggah audio atau video (ekstraksi audio lokal di browser), mengunggah maksimal 3 foto wajah (*face stickers* untuk tema yang mendukung), mengedit transkrip/subtitle, dan mengekspor video MP4 1080×1920 langsung di perangkatnya.
2. **Sistem Otomatis (Backend API & Webhook):**
   - Memvalidasi kompatibilitas perangkat (sisi klien), memproses transaksi & webhook Midtrans QRIS, memotong saldo detik voucher secara atomik di Neon PostgreSQL, menjalankan transkripsi Groq Whisper & pembuatan *SceneGraph* via Google Gemini, serta melakukan *auto-refund* kredit detik jika proses AI gagal.

## 3. Arsitektur & Lingkungan Kerja
- **Framework:** Next.js (App Router, TypeScript) + Tailwind CSS.
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM (non-destructive schema, aman untuk `drizzle-kit push`).
- **Mesin Render Klien:**
  - **3D Engine:** Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`) untuk 6 tema 3D Motion.
  - **2D / Video Overlay Engine:** HTML5 Canvas 2D untuk 4 tema Motion Graphic & 2 tema Video Edit (kinetic typography, stiker wajah dengan penghapusan latar, subtitle sorot kata-per-kata).
  - **MP4 Exporter Deterministik:** WebCodecs API (`VideoEncoder` H.264 `avc1.42001f`, `AudioEncoder` AAC) + `mp4-muxer` + Web Audio API (pencampuran audio pengguna & SFX bawaan `whoosh`, `pop`, `vine_boom`).
- **Layanan AI & Pembayaran (In-Memory / Tanpa Penyimpanan Media):**
  - **Speech-to-Text:** Groq Whisper API (`whisper-large-v3`, `verbose_json`, `word` timestamps).
  - **Scene Graph AI:** Google Gemini API (`@google/genai` dengan Structured Outputs JSON Schema).
  - **Pembayaran:** Midtrans Snap QRIS (`POST /api/voucher/create` & `POST /api/voucher/webhook`).
- **Mode Simulasi / Sandbox Lokal Otomatis:** Jika variabel lingkungan (`.env`: `DATABASE_URL`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `MIDTRANS_SERVER_KEY`) belum diisi saat pengujian lokal, backend otomatis menyediakan fallback simulasi deterministik (penyimpanan memori sementara + transkripsi/SceneGraph sintetis + simulasi settlement QRIS) agar seluruh alur UI & export MP4 tetap dapat diuji coba tanpa error.
- **Struktur Direktori Modular:**
  - `src/db/schema.ts` & `src/db/index.ts`
  - `src/themes/registry.ts`
  - `src/lib/compatibility.ts`, `src/lib/exporter.ts`, `src/lib/i18n.ts`
  - `src/components/engine/ThreeSceneRenderer.tsx` & `src/components/engine/Motion2DRenderer.tsx`
  - `src/app/page.tsx` & `src/app/playground/page.tsx`
  - `src/app/api/voucher/create/route.ts`, `src/app/api/voucher/webhook/route.ts`, `src/app/api/voucher/check/route.ts`
  - `src/app/api/generate-scenes/route.ts`

## 4. Alur Kerja Aplikasi (User Flow)
1. **Landing Page (`/`)**: Pengunjung melihat 6 bagian konversi bergaya *Lumio Dark Glass*, memilih bahasa (`ID` / `EN`), memfilter 12 tema berdasarkan kategori (`All 12`, `3D Motion 6`, `Motion Graphic 4`, `Video Edit 2`), mencoba pratinjau interaktif live di galeri *Made with AI*, dan mengklik **Make a video / Buat Video** menuju `/playground#tema=<slug>`.
2. **Playground Guard (`/playground#tema=...`)**: Aplikasi membaca hash URL `#tema=<slug>` tanpa reload halaman, lalu menjalankan `checkBrowserCompatibility()` untuk memeriksa `VideoEncoder`, `AudioEncoder`, dan `WebGL2RenderingContext`. Jika tidak didukung (misalnya browser in-app media sosial), tampilkan peringatan mencolok sebelum transaksi voucher.
3. **Aktivasi / Pembelian Voucher**:
   - Pengguna memasukkan kode `PG-XXXXX-XXXXX` dan klik **Pakai** (`/api/voucher/check`), sisa detik & masa berlaku disimpan di `localStorage` dan ditampilkan live.
   - Atau membuka akordeon **Beli voucher** → memilih paket (`30_MIN`, `60_MIN`, `90_MIN`) → memunculkan modal Midtrans Snap QRIS (Order ID `INV-YYYYMMDD-XXXX`, hitung mundur 1 jam) → kode otomatis terisi setelah settlement.
4. **Persiapan Bahan (3 detik – 5 menit)**:
   - Rekam mikrofon langsung (`MediaRecorder` + visualisasi gelombang audio) ATAU pilih file audio/video (jika video dipilih, audio diekstrak lokal di browser via Web Audio API tanpa mengunggah video ke server).
   - Unggah hingga 3 foto wajah (*face stickers*) jika `supportsFacePhotos === true` (pembersihan background sisi klien).
   - Opsional: Tempel lirik/naskah → klik **Hasilkan subtitle** (`mode: 'transcribe_only'`) untuk mengedit kata sebelum render final.
   - Pilih FPS (`24`, `30`, `60`) dan Bahasa Ujaran (`Indonesia`, `English`, `Melayu`).
5. **Generasi Adegan & Export MP4**:
   - Klik **Buat video** → `POST /api/generate-scenes` (`mode: 'full_scenes'`) memotong saldo detik secara atomik di DB, mengirim buffer audio ke Groq Whisper + Gemini JSON Schema, dan mengembalikan `SceneGraph[]`. Jika AI gagal, saldo otomatis di-refund (`REFUND_FAILED_AI`).
   - Browser menjalankan `exportVideoToMp4()` frame-by-frame secara deterministik (`t = frameIndex / fps`), memadukan render 3D/2D + subtitle sorot kata + stiker wajah + audio/SFX ke dalam file `.mp4` (1080×1920) siap unduh dengan indikator persentase progres real-time.

## 5. Desain Basis Data (Neon PostgreSQL + Drizzle ORM)
1. **`vouchers`**
   - `id`: `uuid` (PK, `defaultRandom`)
   - `code`: `varchar(20)` (Unique, Not Null — format `PG-XXXXX-XXXXX`)
   - `package_name`: `varchar(32)` (Not Null — `30_MIN`, `60_MIN`, `90_MIN`)
   - `initial_seconds`: `integer` (Not Null — `1800`, `3600`, `5400`)
   - `remaining_seconds`: `integer` (Not Null)
   - `expires_at`: `timestamp with time zone` (Not Null — 3, 5, atau 7 hari dari pembayaran)
   - `status`: `varchar(16)` (Not Null — `ACTIVE`, `EXPIRED`, `DEPLETED`)
   - `created_at`: `timestamp with time zone` (`defaultNow`)
2. **`transactions`**
   - `id`: `uuid` (PK, `defaultRandom`)
   - `order_id`: `varchar(64)` (Unique, Not Null — sekuensial harian `INV-YYYYMMDD-XXXX`)
   - `voucher_id`: `uuid` (FK -> `vouchers.id`, nullable hingga lunas)
   - `package_name`: `varchar(32)` (Not Null)
   - `amount_idr`: `integer` (Not Null — `49000`, `79000`, `99000`)
   - `midtrans_transaction_id`: `varchar(128)`
   - `payment_status`: `varchar(20)` (Not Null — `PENDING`, `SETTLEMENT`, `EXPIRE`, `FAILED`)
   - `paid_at`: `timestamp with time zone`
   - `created_at`: `timestamp with time zone` (`defaultNow`)
3. **`usage_logs`**
   - `id`: `uuid` (PK, `defaultRandom`)
   - `voucher_id`: `uuid` (FK -> `vouchers.id`, Not Null)
   - `theme_slug`: `varchar(64)` (Not Null)
   - `audio_duration_sec`: `integer` (Not Null)
   - `action_type`: `varchar(32)` (Not Null — `DEDUCT`, `REFUND_FAILED_AI`)
   - `created_at`: `timestamp with time zone` (`defaultNow`)

## 6. Aturan Validasi & Logika Khusus
- **Durasi Audio:** Minimal 3 detik, maksimal 300 detik (5 menit). Audio di luar rentang ditolak dengan pesan jelas.
- **Penomoran Order ID Sekuensial Anti-Tabrakan:** Generator `INV-YYYYMMDD-XXXX` memindai nilai `MAX` pada tanggal berjalan di dalam transaksi database agar aman dari duplikasi saat permintaan bersamaan.
- **Transaksi Atomik & Auto-Refund:** Pemotongan detik voucher (`DEDUCT`) dilakukan di dalam DB transaction sebelum memanggil Groq/Gemini dengan syarat `status === 'ACTIVE'`, `expires_at > now()`, dan `remaining_seconds >= durationSec`. Jika pemanggilan AI gagal atau timeout, sistem wajib mengembalikan `durationSec` ke `vouchers.remaining_seconds` (dan mengembalikan status `ACTIVE` jika sempat `DEPLETED`) serta mencatat log `REFUND_FAILED_AI`.
- **12 Tema Terdaftar (`src/themes/registry.ts`):**
  - *3D Motion (6):* `roblox_bot` (Toy Talk), `roblox_solo` (Toy Talk Solo), `brick_talk` (Brick Talk), `brick_duo` (Brick Talk Duo), `toy_city` (Toy City), `upgrade_city` (Upgrade City).
  - *Motion Graphic (4):* `mgtext` (Kinetic Explainer), `story_pop` (Story Pop), `music_beat` (Kinetic Beat — `supportsFacePhotos: true`), `pastel_puff` (Pastel Puff).
  - *Video Edit (2):* `video_podcast` (Story Telling), `creator_kit` (Creator Kit).

## 7. Rencana Antarmuka (UI/UX "Lumio Dark Glass" & Responsif Mobile + PC)
- **Estetika:** Deep Obsidian Navy (`#0B0E14` → `#111622`) + radial royal-blue ambient glow, Dark Slate Glass (`rgba(22, 28, 40, 0.75)` + `backdrop-blur-md` + border `rgba(255, 255, 255, 0.08)`), aksen Electric Royal Blue (`#1D63FF` → `#3B82F6`), tipografi Crisp White (`#F8FAFC`), Cool Muted Gray (`#94A3B8`), Sky Blue (`#60A5FA`), ikon vektor SVG (`lucide-react`), radius `rounded-2xl` & `rounded-full`.
- **Dual-Bahasa (ID / EN):** Switcher bahasa `ID | EN` di navbar atas Landing Page & header Playground, tersimpan di `localStorage`.
- **Responsif Penuh (HP & PC):**
  - Landing Page: Grid 3 kolom di desktop yang meluruh rapi ke 1–2 kolom di HP; galeri scroll horizontal ramah sentuhan.
  - Playground: Split-screen 2 kolom di desktop (Stage 9:16 kiri + Kontrol kanan) dan bertumpuk rapi vertikal di HP, dengan *Sticky Bottom Action Bar* yang selalu mudah dijangkau jempol.

## 8. Kriteria Pengujian
- [x] `npm run build` dan pengecekan TypeScript (`tsc --noEmit`) lulus tanpa error atau missing imports.
- [ ] Landing Page `/` menampilkan 6 bagian lengkap, filter 12 tema berfungsi, galeri interaktif live berjalan dengan toggle audio, dan toggle `ID/EN` mengubah teks secara instan.
- [ ] Navigasi ke `/playground#tema=roblox_bot` langsung memuat tema `Toy Talk` tanpa reload; pergantian tema di dropdown memperbarui URL hash & renderer 3D/2D.
- [ ] Compatibility Guard memeriksa `VideoEncoder`, `AudioEncoder`, dan `WebGL2RenderingContext`.
- [ ] Voucher Check, Create (QRIS modal), Webhook settlement, serta Generate Scenes (`DEDUCT` + `REFUND_FAILED_AI` saat error) bekerja baik dalam mode Neon/API maupun mode Simulasi Lokal.
- [ ] Ekspor video WebCodecs + `mp4-muxer` menghasilkan file `.mp4` 1080×1920 valid lengkap dengan audio & SFX yang dapat diputar dan diunduh.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================

- **Status Arsitektur & Lingkungan Aktif:** Seluruh modul v1.0 telah selesai diimplementasikan dan lulus `tsc --noEmit` + `next build` (Next.js 16.4.6 Turbopack, React 19, Tailwind CSS v4, Drizzle ORM + Neon PostgreSQL, Three.js / R3F v9, WebCodecs + `mp4-muxer`, Groq SDK, Google GenAI SDK, Midtrans Snap QRIS). Dual-Bahasa (`ID/EN`), Responsif Mobile & Desktop, dengan Mode Simulasi Lokal otomatis (`PG-DEMO1-2026A`) bila `.env` belum diisi.
- **Skema Kolom Database Terkini:** `vouchers` (`id`, `code`, `package_name`, `initial_seconds`, `remaining_seconds`, `expires_at`, `status`, `created_at`), `transactions` (`id`, `order_id`, `voucher_id`, `package_name`, `amount_idr`, `midtrans_transaction_id`, `payment_status`, `paid_at`, `created_at`), `usage_logs` (`id`, `voucher_id`, `theme_slug`, `audio_duration_sec`, `action_type`, `created_at`).
- **Logika Bisnis & Formula Hitung Berlaku:**
  - Paket Voucher: `30_MIN` (1800 dtk, Rp49.000, 3 hari), `60_MIN` (3600 dtk, Rp79.000, 5 hari), `90_MIN` (5400 dtk, Rp99.000, 7 hari).
  - Penagihan per detik (`audio_duration_sec`) secara atomik di PostgreSQL (`UPDATE ... WHERE status = 'ACTIVE' AND expires_at > NOW() AND remaining_seconds >= durationSec`) + auto-refund `REFUND_FAILED_AI` jika Groq/Gemini gagal.
  - Format Voucher: `PG-XXXXX-XXXXX`; Format Order ID: `INV-YYYYMMDD-XXXX`.
- **Log Pembaruan Resmi:**
  - *v1.0 (Initial Build Complete):* Implementasi penuh seluruh berkas proyek sesuai PRD v1.0, terverifikasi lulus `npx tsc --noEmit` dan `npm run build`.
  - *v1.1 (Midtrans, Dynamic Theme Inputs & Video Overlay Fix):* Sanitasi kutip/spasi env var (`src/lib/env.ts`), endpoint & Basic Auth `serverKey:` Midtrans Snap + debug non-2xx + loader dinamis `snap.js`, input Playground dinamis (Kategori A `Video Kamu` + toggle Subtitle On/Off untuk `video_overlay`, Kategori B `Fotomu di video · Maks 3`, Kategori C `Voice Over`), komposit video scaled-cover 1080×1920 di `Motion2DRenderer` & `exporter.ts`, dukungan demo `PG-DEMO1-2026A` saat Neon aktif, serta tampilan pesan error spesifik di status bar & toast.
  - *v1.2 (Creator Kit & Story Telling Reference Alignment):* Penyelarasan tema `creator_kit` (`supportsFacePhotos: false` sesuai kategori Edit Video), visual panggung & thumbnail khusus `video_podcast` (kartu popup editorial) dan `creator_kit` (pil callout kreator), panduan `CARA PAKAI` khusus Edit Video, serta deskripsi dan deteksi ekstensi video pada `VIDEO KAMU · MAKS 5 MENIT`.

