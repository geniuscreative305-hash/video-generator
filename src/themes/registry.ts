export type ThemeCategory = '3D Motion' | 'Motion Graphic' | 'Video Edit';
export type ThemeEngineType = '3d' | '2d' | 'video_overlay';

export interface ThemeConfig {
  slug: string;
  name: string;
  category: ThemeCategory;
  indexNumber: number;
  engineType: ThemeEngineType;
  description: string;
  descriptionId: string;
  bestFor: string[];
  bestForId: string[];
  supportsFacePhotos: boolean;
  geminiSystemPrompt: string;
  defaultSfx: string[];
  accentHex: string;
  secondaryHex: string;
  sampleLineEn: string;
  sampleLineId: string;
}

export const THEMES: ThemeConfig[] = [
  // =========================================================================
  // 3D MOTION (6)
  // =========================================================================
  {
    slug: 'roblox_bot',
    name: 'Toy Talk',
    category: '3D Motion',
    indexNumber: 1,
    engineType: '3d',
    description:
      'Blocky avatar and mini robot sitting at a studio desk for lively 2-person podcast dialogues and hot takes.',
    descriptionId:
      'Avatar balok & robot mini di meja studio untuk obrolan podcast 2 orang, debat seru, dan opini cepat.',
    bestFor: ['2-Person Dialogue', 'Podcast Clips', 'Hot Takes', 'Storytelling'],
    bestForId: ['Dialog 2 Orang', 'Klip Podcast', 'Opini Panas', 'Cerita Seru'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a dual-host blocky desk podcast ("host_1" is the Toy Avatar on the left, "host_2" is the Mini Bot on the right). Alternate activeSpeaker naturally on conversational turns or punchlines, cut cameraAngle between "wide", "close_up_left", and "close_up_right", pick expressive emotions ("excited", "shocked", "thinking", "laughing", "serious"), extract 1-3 punchy kineticWords per beat, and trigger "pop" or "vine_boom" on comedic twists.',
    defaultSfx: ['pop', 'whoosh', 'vine_boom'],
    accentHex: '#3B82F6',
    secondaryHex: '#60A5FA',
    sampleLineEn: 'Wait, you made this whole 3D podcast just by talking into your mic?!',
    sampleLineId: 'Serius, kamu bikin video podcast 3D ini cuma modal ngomong ke mik?!',
  },
  {
    slug: 'roblox_solo',
    name: 'Toy Talk Solo',
    category: '3D Motion',
    indexNumber: 2,
    engineType: '3d',
    description:
      'Solo blocky presenter at a neon studio desk with dynamic close-ups and reactive head-bobbing.',
    descriptionId:
      'Presenter balok tunggal di meja studio neon dengan close-up dinamis dan gerakan kepala mengikuti suara.',
    bestFor: ['Solo Commentary', 'Tutorials', 'Daily Vlogs', 'Product Tips'],
    bestForId: ['Komentar Solo', 'Tutorial Singkat', 'Vlog Harian', 'Tips Produk'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a solo blocky presenter ("host_1"). Keep activeSpeaker as "host_1", vary cameraAngle between "wide" and "close_up_left" for emphasis, highlight 1-3 kineticWords per phrase, and add "whoosh" on topic shifts.',
    defaultSfx: ['whoosh', 'pop'],
    accentHex: '#2563EB',
    secondaryHex: '#38BDF8',
    sampleLineEn: 'Three productivity hacks nobody told you about until today.',
    sampleLineId: 'Tiga trik produktif yang jarang dibahas tapi langsung bikin kerjaan kelar.',
  },
  {
    slug: 'brick_talk',
    name: 'Brick Talk',
    category: '3D Motion',
    indexNumber: 3,
    engineType: '3d',
    description:
      'Studded toy-brick stage with an expressive brick narrator delivering snappy explainers.',
    descriptionId:
      'Panggung balok susun dengan narator mainan ekspresif untuk penjelasan cepat yang mudah dicerna.',
    bestFor: ['Fun Facts', 'Edu Content', 'History Bites', 'Tech Explainers'],
    bestForId: ['Fakta Unik', 'Konten Edukasi', 'Cerita Sejarah', 'Penjelasan Tech'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a brick-toy studio explainer led by "host_1". Switch cameraAngle between "wide" and "close_up_left", keep kineticWords bold and educational, and use "pop" on key facts.',
    defaultSfx: ['pop', 'whoosh'],
    accentHex: '#F59E0B',
    secondaryHex: '#3B82F6',
    sampleLineEn: 'Did you know a single brick sequence can hold over four hundred pounds?',
    sampleLineId: 'Tahukah kamu? Susunan balok sekecil ini bisa menahan beban ratusan kilo!',
  },
  {
    slug: 'brick_duo',
    name: 'Brick Talk Duo',
    category: '3D Motion',
    indexNumber: 4,
    engineType: '3d',
    description:
      'Two colorful brick characters trading rapid-fire Q&A, skits, and myth-busting banter.',
    descriptionId:
      'Dua karakter balok warna-warni saling lempar tanya-jawab cepat, sketsa komedi, dan bongkar mitos.',
    bestFor: ['Q&A Skits', 'Myth Busting', 'Debates', 'Comedy Bits'],
    bestForId: ['Sketsa Tanya-Jawab', 'Bongkar Mitos', 'Debat Ringan', 'Komedi Singkat'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct two brick characters ("host_1" and "host_2") doing energetic Q&A banter. Alternate speakers and cameraAngle ("close_up_left", "close_up_right", "wide"), and use "vine_boom" on surprising answers.',
    defaultSfx: ['pop', 'vine_boom', 'whoosh'],
    accentHex: '#EF4444',
    secondaryHex: '#60A5FA',
    sampleLineEn: 'Wait—is coffee actually a fruit seed?! Yep, technically a cherry pit!',
    sampleLineId: 'Tunggu—kopi itu sebenernya biji buah?! Iya, secara teknis biji buah ceri!',
  },
  {
    slug: 'toy_city',
    name: 'Toy City',
    category: '3D Motion',
    indexNumber: 5,
    engineType: '3d',
    description:
      'Miniature 3D city skyline with floating glowing blocks and energetic narrator framing.',
    descriptionId:
      'Kota miniatur 3D dengan gedung balok bercahaya untuk berita lokal, bisnis, dan cerita urban.',
    bestFor: ['City Stories', 'Business News', 'Real Estate', 'Travel Recaps'],
    bestForId: ['Cerita Kota', 'Berita Bisnis', 'Properti', 'Rekap Traveling'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a miniature 3D Toy City flyover with host_1 narrating. Use sweeping cameraAngle transitions ("wide", "close_up_left", "close_up_right"), crisp kineticWords, and "whoosh" SFX between city beats.',
    defaultSfx: ['whoosh', 'pop'],
    accentHex: '#06B6D4',
    secondaryHex: '#3B82F6',
    sampleLineEn: 'Welcome to the fastest-growing creative district built in miniature 3D.',
    sampleLineId: 'Selamat datang di distrik kreatif paling ramai dalam versi kota miniatur 3D.',
  },
  {
    slug: 'upgrade_city',
    name: 'Upgrade City',
    category: '3D Motion',
    indexNumber: 6,
    engineType: '3d',
    description:
      'Futuristic cyber-block metropolis with rising power towers synced to your vocal energy.',
    descriptionId:
      'Kota masa depan bergaya cyber-block dengan menara energi yang naik turun mengikuti ritme suaramu.',
    bestFor: ['Motivational', 'Tech Launches', 'Finance Tips', 'Level-Up Stories'],
    bestForId: ['Motivasi', 'Peluncuran Tech', 'Tips Finansial', 'Cerita Level-Up'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct an energetic Upgrade City futuristic stage. Emphasize upward momentum, strong kineticWords, dramatic "wide" to "close_up_right" cuts, and "whoosh" or "vine_boom" on big takeaways.',
    defaultSfx: ['whoosh', 'vine_boom'],
    accentHex: '#6366F1',
    secondaryHex: '#38BDF8',
    sampleLineEn: 'Level up your daily workflow and watch the skyline transform.',
    sampleLineId: 'Tingkatkan alur kerjamu hari ini dan lihat kotamu berubah drastis.',
  },

  // =========================================================================
  // MOTION GRAPHIC (4)
  // =========================================================================
  {
    slug: 'mgtext',
    name: 'Kinetic Explainer',
    category: 'Motion Graphic',
    indexNumber: 7,
    engineType: '2d',
    description:
      'Bold editorial kinetic typography with geometric callouts, progress bars, and punchy highlights.',
    descriptionId:
      'Tipografi kinetik tegas dengan kartu sorotan geometris, bilah progres, dan penekanan kata kunci.',
    bestFor: ['Hooks & Scripts', 'SaaS Demos', 'Quotes', 'Educational Reels'],
    bestForId: ['Hook Konten', 'Demo Produk', 'Kutipan Tegas', 'Reels Edukasi'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a clean kinetic typography explainer. Select high-impact kineticWords for oversized animated text cards, mark emotional beats, and trigger "pop" or "whoosh" on key statistics or hooks.',
    defaultSfx: ['pop', 'whoosh'],
    accentHex: '#3B82F6',
    secondaryHex: '#93C5FD',
    sampleLineEn: 'Stop editing timelines for four hours when voice alone does the job.',
    sampleLineId: 'Stop habiskan empat jam edit timeline kalau suara saja sudah cukup.',
  },
  {
    slug: 'story_pop',
    name: 'Story Pop',
    category: 'Motion Graphic',
    indexNumber: 8,
    engineType: '2d',
    description:
      'Layered glassmorphic floating cards, bouncy speech bubbles, and snappy word-by-word captions.',
    descriptionId:
      'Kartu kaca melayang berlapis, gelembung teks membal, dan subtitle per kata yang lincah.',
    bestFor: ['Storytime', 'Listicles', 'Daily Tips', 'Creator Updates'],
    bestForId: ['Storytime', 'Daftar Tips', 'Tips Harian', 'Update Kreator'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a bouncy Story Pop motion-graphic sequence. Use playful expressions ("excited", "laughing", "shocked"), 2-word kineticWords pops, and "pop" SFX on list items.',
    defaultSfx: ['pop', 'whoosh'],
    accentHex: '#0EA5E9',
    secondaryHex: '#60A5FA',
    sampleLineEn: 'Number one: always hook your viewer within the first two seconds!',
    sampleLineId: 'Pertama: pastikan penonton langsung terpikat di dua detik pertama!',
  },
  {
    slug: 'music_beat',
    name: 'Kinetic Beat',
    category: 'Motion Graphic',
    indexNumber: 9,
    engineType: '2d',
    description:
      'Audio-reactive pulse rings, lyric-style kinetic beats, and floating cutout face stickers.',
    descriptionId:
      'Cincin pulsa reaktif audio, lirik/ucapan berdetak dinamis, dan stiker wajah melayang ikut irama.',
    bestFor: ['Music & Rap', 'Reaction Clips', 'Face Stickers', 'Hype Intros'],
    bestForId: ['Musik & Rap', 'Klip Reaksi', 'Stiker Wajah', 'Intro Hype'],
    supportsFacePhotos: true,
    geminiSystemPrompt:
      'Direct a high-energy Kinetic Beat visual synced to rhythm and vocal peaks. Output punchy 1-2 word kineticWords, enthusiastic expressions, and "vine_boom" or "pop" on beat drops.',
    defaultSfx: ['vine_boom', 'pop', 'whoosh'],
    accentHex: '#2563EB',
    secondaryHex: '#38BDF8',
    sampleLineEn: 'Drop the beat, bounce the face stickers, and watch the captions glow!',
    sampleLineId: 'Gas iramanya, goyang stiker wajahmu, dan biarkan subtitle menyala!',
  },
  {
    slug: 'pastel_puff',
    name: 'Pastel Puff',
    category: 'Motion Graphic',
    indexNumber: 10,
    engineType: '2d',
    description:
      'Soft rounded clouds, soothing gradient orbs, and gentle pill subtitles for calm narration.',
    descriptionId:
      'Awan lembut membulat, orb gradien menenangkan, dan subtitle kapsul halus untuk narasi santai.',
    bestFor: ['Self-Care', 'ASMR Stories', 'Book Quotes', 'Soft Promos'],
    bestForId: ['Self-Care', 'Cerita Santai', 'Kutipan Buku', 'Promo Lembut'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a calm, soothing Pastel Puff motion graphic. Favor gentle transitions, warm expressions ("thinking", "happy"), minimal "pop" SFX, and clean readable kineticWords.',
    defaultSfx: ['pop'],
    accentHex: '#818CF8',
    secondaryHex: '#BAE6FD',
    sampleLineEn: 'Take a deep breath—great stories do not have to feel rushed.',
    sampleLineId: 'Tarik napas pelan—cerita yang bagus tidak perlu terburu-buru.',
  },

  // =========================================================================
  // VIDEO EDIT (2)
  // =========================================================================
  {
    slug: 'video_podcast',
    name: 'Story Telling',
    category: 'Video Edit',
    indexNumber: 11,
    engineType: 'video_overlay',
    description:
      'Cinematic dark vignette frame with pro broadcast waveform, chapter pills, and word-synced captions.',
    descriptionId:
      'Bingkai sinematik gelap dengan gelombang audio siaran pro, label bab, dan subtitle sinkron kata.',
    bestFor: ['Narrated Videos', 'Podcast Highlights', 'Reviews', 'Case Studies'],
    bestForId: ['Video Narasi', 'Highlight Podcast', 'Ulasan Produk', 'Studi Kasus'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a Story Telling broadcast overlay. Segment the audio into clear narrative beats with concise topic kineticWords, steady cameraAngle framing, and subtle "whoosh" transitions.',
    defaultSfx: ['whoosh'],
    accentHex: '#1D63FF',
    secondaryHex: '#60A5FA',
    sampleLineEn: 'Here is the exact behind-the-scenes breakdown of how this launched.',
    sampleLineId: 'Ini dia cerita lengkap di balik layar bagaimana proyek ini diluncurkan.',
  },
  {
    slug: 'creator_kit',
    name: 'Creator Kit',
    category: 'Video Edit',
    indexNumber: 12,
    engineType: 'video_overlay',
    description:
      'High-retention creator HUD with dynamic progress bar, emphasis popups, and sticker reactions.',
    descriptionId:
      'HUD kreator retensi tinggi dengan bilah progres dinamis, popup penekanan, dan stiker reaksi.',
    bestFor: ['TikTok & Reels', 'YouTube Shorts', 'Tutorial Overlays', 'Reaction Edits'],
    bestForId: ['TikTok & Reels', 'YouTube Shorts', 'Overlay Tutorial', 'Edit Reaksi'],
    supportsFacePhotos: false,
    geminiSystemPrompt:
      'Direct a high-retention Creator Kit overlay. Highlight hook words in kineticWords, switch expressions rapidly to keep attention, and trigger "pop" or "vine_boom" on key takeaways.',
    defaultSfx: ['pop', 'whoosh', 'vine_boom'],
    accentHex: '#3B82F6',
    secondaryHex: '#22D3EE',
    sampleLineEn: 'Save this creator kit preset before your next vertical video upload!',
    sampleLineId: 'Simpan preset Creator Kit ini sebelum upload video vertikalmu berikutnya!',
  },
];

export const DEFAULT_THEME_SLUG = 'roblox_bot';

export function getThemeBySlug(slug: string | null | undefined): ThemeConfig {
  if (!slug) {
    return THEMES[0];
  }
  const clean = slug.replace(/^#?tema=/, '').trim();
  return THEMES.find((t) => t.slug === clean) ?? THEMES[0];
}

