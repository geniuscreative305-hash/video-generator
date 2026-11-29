export type UiLocale = 'en' | 'id';

export const LOCALE_STORAGE_KEY = 'animasiku_locale';

export function getStoredLocale(defaultLocale: UiLocale = 'en'): UiLocale {
  if (typeof window === 'undefined') return defaultLocale;
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return saved === 'id' || saved === 'en' ? saved : defaultLocale;
}

export function setStoredLocale(locale: UiLocale): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
}

export const LANDING_COPY = {
  en: {
    brand: 'AnimasiKu',
    nav: {
      howItWorks: 'How it works',
      themes: 'Themes',
      gallery: 'Gallery',
      pricing: 'Pricing',
      faq: 'FAQ',
      cta: 'Make a video',
    },
    ticker:
      'READY FOR: TikTok · Instagram Reels · YouTube Shorts · WhatsApp Status · 1080x1920 · 60 FPS · AUTOMATIC SUBTITLES · 12 THEMES',
    hero: {
      badge: 'VOICE-TO-MOTION ENGINE · NO EDITING NEEDED',
      title: 'Three steps, no editing.',
      subtitle:
        'No video editing or design skills needed. You just talk, and AI puts the pictures together.',
      cta: 'Make a video',
      secondaryCta: 'Explore 12 themes',
      steps: [
        {
          step: 'STEP 01',
          title: 'Pick a theme',
          desc: 'Choose from 12 3D Motion, Motion Graphic, and Video Edit templates ready for 9:16 vertical feeds.',
        },
        {
          step: 'STEP 02',
          title: 'Add your voice, video, or photos',
          desc: 'Record straight from your mic or drop an audio/video file. Media stays in your browser.',
        },
        {
          step: 'STEP 03',
          title: 'Your video is ready',
          desc: 'AI syncs word subtitles, camera cuts, and 3D reactions—then exports crisp 1080x1920 MP4 up to 60 FPS.',
        },
      ],
    },
    themes: {
      eyebrow: '12 READY-TO-USE TEMPLATES',
      title: 'Pick the style, the rest is automatic',
      subtitle:
        'Every theme comes with automated camera framing, reactive motion, and word-highlighted subtitles.',
      tabs: {
        all: 'All 12',
        '3D Motion': '3D Motion 6',
        'Motion Graphic': 'Motion Graphic 4',
        'Video Edit': 'Video Edit 2',
      },
      cta: 'Make a video',
    },
    gallery: {
      eyebrow: 'LIVE ENGINE SHOWCASE',
      title: 'Made with AI',
      subtitle:
        'Click any vertical card to unmute synthesized preview audio and inspect real-time 3D & 2D motion.',
      playAudio: 'Play preview',
      muteAudio: 'Mute preview',
    },
    pricing: {
      eyebrow: 'ZERO SUBSCRIPTIONS',
      title: 'Pay per minute of video',
      subtitle:
        'Top up prepaid voucher seconds when you need them. No monthly lock-in, no hidden rendering fees.',
      perMinuteLabel: 'per minute',
      validLabel: 'Valid',
      daysLabel: 'days',
      minutesLabel: 'minutes',
      buyBtn: 'Get voucher in Playground',
      guarantees: [
        'Exact per-second billing — unused seconds stay on your voucher code.',
        'Automatic credit refund if AI transcription or scene generation fails.',
        'Instant Midtrans QRIS checkout — no account registration required.',
      ],
    },
    faq: {
      eyebrow: 'FREQUENTLY ASKED QUESTIONS',
      title: 'Everything you need to know',
      items: [
        {
          q: 'What audio and video formats are supported?',
          a: 'You can record directly with your microphone or upload MP3, WAV, M4A, OGG, WebM, MP4, or MOV files. When you pick a video file, your browser extracts the audio locally without uploading your video.',
        },
        {
          q: 'What is the minimum and maximum video duration?',
          a: 'Each generated video supports 3 seconds up to 5 minutes (300 seconds) per render.',
        },
        {
          q: 'How long does rendering take on my device?',
          a: 'Rendering runs natively in your browser via WebCodecs hardware acceleration. A 30-second clip typically exports in 10–25 seconds at 30 FPS or 20–45 seconds at 60 FPS.',
        },
        {
          q: 'Does it work on mobile browsers?',
          a: 'Yes! Chrome, Edge, and Safari 16.4+ on modern phones and desktops are supported. Avoid in-app browsers inside TikTok, Instagram, or WhatsApp—open directly in your main browser.',
        },
        {
          q: 'Which spoken languages are supported?',
          a: 'Speech-to-text and kinetic subtitles support Indonesian (ID), English (EN), and Malay (MS), plus manual transcript editing for Javanese or Sundanese spelling.',
        },
        {
          q: 'Are my voice recordings or face photos stored on your server?',
          a: 'Never. Audio is processed strictly in-memory for word timestamps and immediately discarded. Video extraction, background removal, and MP4 encoding happen 100% locally in your browser.',
        },
      ],
    },
    finalCta: {
      title: 'Try it now, your video is ready today',
      subtitle: 'Pick any of the 12 themes and generate your first 1080x1920 clip in minutes.',
      btn: 'Open Playground',
    },
    footer: {
      tagline:
        'AI Voice-to-Motion vertical video generator running right in your browser. Zero accounts, zero server storage.',
      termsTitle: 'Voucher Terms',
      terms: [
        'Vouchers expire 3, 5, or 7 days after settlement.',
        'Per-second deduction starts only when generating scenes.',
        'Automatic full refund on AI pipeline errors.',
      ],
      privacyTitle: 'Zero-Storage Privacy',
      privacy: [
        'No user accounts or passwords.',
        'Zero server-side audio, video, or photo storage.',
        'Client-side WebCodecs MP4 export.',
      ],
      linksTitle: 'Navigation',
    },
  },
  id: {
    brand: 'AnimasiKu',
    nav: {
      howItWorks: 'Cara kerja',
      themes: 'Tema',
      gallery: 'Galeri',
      pricing: 'Harga',
      faq: 'FAQ',
      cta: 'Buat video',
    },
    ticker:
      'SIAP UNTUK: TikTok · Instagram Reels · YouTube Shorts · Status WhatsApp · 1080x1920 · 60 FPS · SUBTITLE OTOMATIS · 12 TEMA',
    hero: {
      badge: 'MESIN VOICE-TO-MOTION · TANPA EDITING',
      title: 'Tiga langkah, tanpa edit.',
      subtitle:
        'Tidak perlu keahlian edit video atau desain. Kamu cukup bicara, AI yang menyusun gambar dan geraknya.',
      cta: 'Buat video',
      secondaryCta: 'Lihat 12 tema',
      steps: [
        {
          step: 'STEP 01',
          title: 'Pilih tema',
          desc: 'Pilih dari 12 template 3D Motion, Motion Graphic, dan Video Edit siap format vertikal 9:16.',
        },
        {
          step: 'STEP 02',
          title: 'Masukkan suara, video, atau foto',
          desc: 'Rekam langsung dari mik atau pilih file audio/video. Media tetap aman di browser kamu.',
        },
        {
          step: 'STEP 03',
          title: 'Videomu langsung jadi',
          desc: 'AI menyinkronkan subtitle kata, potongan kamera, dan reaksi 3D—lalu ekspor MP4 1080x1920 hingga 60 FPS.',
        },
      ],
    },
    themes: {
      eyebrow: '12 TEMPLATE SIAP PAKAI',
      title: 'Pilih gayanya, sisanya otomatis',
      subtitle:
        'Setiap tema sudah dibekali framing kamera otomatis, animasi reaktif suara, dan subtitle sorot kata.',
      tabs: {
        all: 'Semua 12',
        '3D Motion': '3D Motion 6',
        'Motion Graphic': 'Motion Graphic 4',
        'Video Edit': 'Video Edit 2',
      },
      cta: 'Buat video',
    },
    gallery: {
      eyebrow: 'PRATINJAU MESIN LANGSUNG',
      title: 'Dibuat dengan AI',
      subtitle:
        'Klik kartu vertikal di bawah untuk menyalakan suara pratinjau sintetis dan melihat animasi 3D & 2D secara langsung.',
      playAudio: 'Putar suara',
      muteAudio: 'Bisukan',
    },
    pricing: {
      eyebrow: 'TANPA LANGGANAN BULANAN',
      title: 'Bayar per menit video',
      subtitle:
        'Isi voucher detik prabayar seperlunya saja. Tanpa ikatan bulanan dan tanpa biaya render tersembunyi.',
      perMinuteLabel: 'per menit',
      validLabel: 'Berlaku',
      daysLabel: 'hari',
      minutesLabel: 'menit',
      buyBtn: 'Beli voucher di Playground',
      guarantees: [
        'Hitungan per detik akurat — sisa detik tetap tersimpan di kode voucher.',
        'Refund menit otomatis jika pembuatan transkrip atau adegan AI gagal.',
        'Checkout Midtrans QRIS instan — tanpa perlu daftar akun atau password.',
      ],
    },
    faq: {
      eyebrow: 'PERTANYAAN UMUM',
      title: 'Semua yang perlu kamu tahu',
      items: [
        {
          q: 'Format audio dan video apa saja yang didukung?',
          a: 'Kamu bisa merekam langsung lewat mikrofon atau mengunggah file MP3, WAV, M4A, OGG, WebM, MP4, atau MOV. Jika memilih video, browser mengekstrak audionya secara lokal tanpa mengunggah videomu.',
        },
        {
          q: 'Berapa batas durasi video minimal dan maksimal?',
          a: 'Setiap video mendukung durasi 3 detik hingga 5 menit (300 detik) per render.',
        },
        {
          q: 'Berapa lama proses render di perangkat saya?',
          a: 'Render berjalan langsung di browser memakai akselerasi WebCodecs. Klip 30 detik umumnya selesai dalam 10–25 detik pada 30 FPS atau 20–45 detik pada 60 FPS.',
        },
        {
          q: 'Apakah bisa dipakai di browser HP?',
          a: 'Bisa! Chrome, Edge, dan Safari 16.4+ di HP maupun laptop didukung. Hindari membuka dari in-app browser TikTok, Instagram, atau WhatsApp—buka langsung di browser utama.',
        },
        {
          q: 'Bahasa ujaran apa saja yang didukung?',
          a: 'Transkripsi otomatis mendukung Bahasa Indonesia (ID), Inggris (EN), dan Melayu (MS), serta kolom koreksi manual untuk ejaan Bahasa Jawa atau Sunda.',
        },
        {
          q: 'Apakah rekaman suara atau foto wajah saya disimpan di server?',
          a: 'Tidak sama sekali. Audio hanya diproses di memori sementara untuk timestamp kata lalu langsung dibuang. Ekstraksi video, hapus latar foto, dan ekspor MP4 berlangsung 100% di browser.',
        },
      ],
    },
    finalCta: {
      title: 'Coba sekarang, videomu jadi hari ini',
      subtitle: 'Pilih salah satu dari 12 tema dan hasilkan video 1080x1920 pertamamu dalam hitungan menit.',
      btn: 'Buka Playground',
    },
    footer: {
      tagline:
        'Generator video vertikal AI Voice-to-Motion langsung di browser. Tanpa akun, tanpa penyimpanan media di server.',
      termsTitle: 'Ketentuan Voucher',
      terms: [
        'Masa berlaku voucher 3, 5, atau 7 hari setelah pembayaran lunas.',
        'Pemotongan saldo per detik hanya terjadi saat membuat adegan.',
        'Saldo otomatis dikembalikan penuh jika sistem AI mengalami gangguan.',
      ],
      privacyTitle: 'Privasi Tanpa Penyimpanan',
      privacy: [
        'Tanpa registrasi akun atau kata sandi.',
        'Nol penyimpanan audio, video, atau foto di server.',
        'Ekspor MP4 lokal via WebCodecs di browser.',
      ],
      linksTitle: 'Navigasi',
    },
  },
} as const;

