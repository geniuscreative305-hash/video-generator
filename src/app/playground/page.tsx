'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Download,
  FileAudio,
  Film,
  ImagePlus,
  Loader2,
  Mic,
  Play,
  Sparkles,
  Square,
  Ticket,
  Trash2,
  Wand2,
} from 'lucide-react';
import { DEFAULT_THEME_SLUG, getThemeBySlug, THEMES } from '@/themes/registry';
import {
  checkBrowserCompatibility,
  type CompatibilityReport,
} from '@/lib/compatibility';
import {
  createSynthesizedDemoAudio,
  decodeMediaToAudio,
  processFaceStickerImage,
  sampleEnvelopeAt,
} from '@/lib/audio-utils';
import { buildDeterministicScenes, buildWordTimestampsFromText } from '@/lib/ai-pipeline';
import { getMidtransSnapScriptConfig } from '@/lib/env';
import { exportVideoToMp4 } from '@/lib/exporter';
import { formatDurationCompact, formatIdr, VOUCHER_PACKAGE_LIST, type VoucherPackageKey } from '@/lib/packages';
import { getStoredLocale, setStoredLocale, type UiLocale } from '@/lib/i18n';
import type {
  FaceStickerAsset,
  SceneBeat,
  SpokenLanguage,
  TargetFps,
  VoucherStatusInfo,
  WordTimestamp,
} from '@/lib/types';
import { LiveStagePreview } from '@/components/LiveStagePreview';
import { NavbarLocaleSwitch } from '@/components/NavbarLocaleSwitch';
import { VoucherPurchaseModal } from '@/components/VoucherPurchaseModal';

const VOUCHER_STORAGE_KEY = 'animasiku_active_voucher';

export default function PlaygroundPage() {
  const [locale, setLocale] = useState<UiLocale>('id');
  const [themeSlug, setThemeSlug] = useState<string>(DEFAULT_THEME_SLUG);
  const [compat, setCompat] = useState<CompatibilityReport | null>(null);

  // Voucher state
  const [voucherInput, setVoucherInput] = useState('');
  const [voucherInfo, setVoucherInfo] = useState<VoucherStatusInfo | null>(null);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [buyAccordionOpen, setBuyAccordionOpen] = useState(false);
  const [purchasePkg, setPurchasePkg] = useState<VoucherPackageKey | null>(null);

  // Audio / Video input state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [mediaName, setMediaName] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [envelope60Hz, setEnvelope60Hz] = useState<Float32Array>(new Float32Array(0));
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [durationSec, setDurationSec] = useState<number>(0);

  // Playback preview state
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewTimeSec, setPreviewTimeSec] = useState(0);
  const [previewAmplitude, setPreviewAmplitude] = useState(0.2);

  // Face stickers (max 3 when theme.supportsFacePhotos)
  const [faceStickers, setFaceStickers] = useState<FaceStickerAsset[]>([]);

  // Transcript & AI scenes
  const [manualTranscript, setManualTranscript] = useState('');
  const [words, setWords] = useState<WordTimestamp[]>([]);
  const [scenes, setScenes] = useState<SceneBeat[]>([]);
  const [transcribing, setTranscribing] = useState(false);

  // Video settings
  const [fps, setFps] = useState<TargetFps>(30);
  const [spokenLang, setSpokenLang] = useState<SpokenLanguage>('id');

  // Render & export state
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Siapkan bahan, lalu buat videonya.');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const previewCtxRef = useRef<AudioContext | null>(null);
  const previewRafRef = useRef<number | null>(null);

  const activeTheme = useMemo(() => getThemeBySlug(themeSlug), [themeSlug]);

  // Initialize locale, hash routing (#tema=...), compatibility guard, and stored voucher
  useEffect(() => {
    const initialLocale = getStoredLocale('id');
    setLocale(initialLocale);
    setStatusMessage(
      initialLocale === 'id'
        ? 'Siapkan bahan, lalu buat videonya.'
        : 'Prepare your audio, then generate your video.'
    );

    const report = checkBrowserCompatibility();
    setCompat(report);
    if (report.recommendedFps) {
      setFps(report.recommendedFps);
    }

    const syncHash = () => {
      const hash = window.location.hash;
      const match = hash.match(/tema=([a-z0-9_]+)/i);
      if (match?.[1]) {
        setThemeSlug(getThemeBySlug(match[1]).slug);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);

    // Check ?buy= query param from Pricing grid
    const params = new URLSearchParams(window.location.search);
    const buyParam = params.get('buy') as VoucherPackageKey | null;
    if (buyParam && ['30_MIN', '60_MIN', '90_MIN'].includes(buyParam)) {
      setBuyAccordionOpen(true);
    }

    // Restore persisted voucher code
    const savedVoucher = window.localStorage.getItem(VOUCHER_STORAGE_KEY);
    if (savedVoucher) {
      setVoucherInput(savedVoucher);
      void applyVoucherCode(savedVoucher);
    }

    // Dynamically inject Midtrans Snap.js (Production vs Sandbox)
    const snapCfg = getMidtransSnapScriptConfig();
    if (snapCfg.clientKey && !snapCfg.clientKey.includes('your_key')) {
      const existing = document.querySelector<HTMLScriptElement>('script[data-midtrans-snap="true"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = snapCfg.scriptUrl;
        script.setAttribute('data-client-key', snapCfg.clientKey);
        script.setAttribute('data-midtrans-snap', 'true');
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    if (!toastError) return;
    const t = window.setTimeout(() => setToastError(null), 7000);
    return () => window.clearTimeout(t);
  }, [toastError]);

  const handleLocaleChange = (next: UiLocale) => {
    setLocale(next);
    setStoredLocale(next);
    if (!rendering && !downloadUrl) {
      setStatusMessage(
        next === 'id'
          ? 'Siapkan bahan, lalu buat videonya.'
          : 'Prepare your audio, then generate your video.'
      );
    }
  };

  const handleThemeSelect = (slug: string) => {
    setThemeSlug(slug);
    window.history.replaceState(null, '', `#tema=${slug}`);
  };

  const applyVoucherCode = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setVoucherLoading(true);
    setVoucherError(null);
    try {
      const res = await fetch('/api/voucher/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Voucher invalid');
      }
      setVoucherInfo(data);
      setVoucherInput(data.code);
      window.localStorage.setItem(VOUCHER_STORAGE_KEY, data.code);
    } catch (err) {
      setVoucherError(err instanceof Error ? err.message : 'Failed to validate voucher');
    } finally {
      setVoucherLoading(false);
    }
  }, []);

  const stopPreviewPlayback = useCallback(() => {
    if (previewRafRef.current) {
      cancelAnimationFrame(previewRafRef.current);
      previewRafRef.current = null;
    }
    if (previewSourceRef.current) {
      try {
        previewSourceRef.current.stop();
      } catch {
        // Already stopped
      }
      previewSourceRef.current = null;
    }
    if (previewCtxRef.current) {
      previewCtxRef.current.close().catch(() => undefined);
      previewCtxRef.current = null;
    }
    setIsPlayingPreview(false);
  }, []);

  const playBufferPreview = useCallback(
    async (
      buf: AudioBuffer,
      env: Float32Array,
      dur: number,
      previewWords: WordTimestamp[],
      previewScenes: SceneBeat[]
    ) => {
      stopPreviewPlayback();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      previewCtxRef.current = ctx;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      previewSourceRef.current = src;

      const startedAt = ctx.currentTime;
      setIsPlayingPreview(true);
      setWords(previewWords);
      setScenes(previewScenes);

      src.onended = () => {
        stopPreviewPlayback();
      };
      src.start(0);

      const step = () => {
        const elapsed = ctx.currentTime - startedAt;
        if (elapsed >= dur) {
          stopPreviewPlayback();
          return;
        }
        setPreviewTimeSec(elapsed);
        setPreviewAmplitude(sampleEnvelopeAt(env, elapsed));
        previewRafRef.current = requestAnimationFrame(step);
      };
      previewRafRef.current = requestAnimationFrame(step);
    },
    [stopPreviewPlayback]
  );

  const handleLoadSamplePreview = async () => {
    setErrorBanner(null);
    const demo = await createSynthesizedDemoAudio(4.5);
    const sampleLine = locale === 'id' ? activeTheme.sampleLineId : activeTheme.sampleLineEn;
    const sampleWords = buildWordTimestampsFromText(sampleLine, demo.durationSec);
    const sampleScenes = buildDeterministicScenes(sampleWords, activeTheme, demo.durationSec);

    setAudioBuffer(demo.audioBuffer);
    setEnvelope60Hz(demo.envelope60Hz);
    setWavBlob(demo.wavBlob);
    setDurationSec(demo.durationSec);
    setMediaName(`sample-${activeTheme.slug}.wav`);
    setManualTranscript(sampleLine);
    setDownloadUrl(null);

    await playBufferPreview(
      demo.audioBuffer,
      demo.envelope60Hz,
      demo.durationSec,
      sampleWords,
      sampleScenes
    );
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorBanner(null);
    setToastError(null);
    setDownloadUrl(null);

    try {
      setStatusMessage(
        locale === 'id'
          ? 'Mengekstrak audio secara lokal di browser...'
          : 'Extracting audio locally in browser...'
      );
      const decoded = await decodeMediaToAudio(file);
      if (decoded.durationSec < 3 || decoded.durationSec > 300) {
        throw new Error(
          locale === 'id'
            ? `Durasi audio (${decoded.durationSec.toFixed(1)} dtk) harus antara 3 detik dan 5 menit.`
            : `Audio duration (${decoded.durationSec.toFixed(1)}s) must be between 3s and 5 minutes.`
        );
      }

      const isVideoFile =
        file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv|avi)$/i.test(file.name);
      if (isVideoFile) {
        const nextVideoUrl = URL.createObjectURL(file);
        setVideoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextVideoUrl;
        });
      } else {
        setVideoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }

      setAudioBuffer(decoded.audioBuffer);
      setEnvelope60Hz(decoded.envelope60Hz);
      setWavBlob(decoded.wavBlob);
      setDurationSec(decoded.durationSec);
      setPreviewTimeSec(0.15);
      setPreviewAmplitude(sampleEnvelopeAt(decoded.envelope60Hz, 0.15));
      setMediaName(file.name);
      setStatusMessage(
        locale === 'id'
          ? `Bahan siap (${decoded.durationSec.toFixed(1)} detik).`
          : `Media ready (${decoded.durationSec.toFixed(1)}s).`
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Failed to decode media file';
      const msg =
        /unable to decode audio data|encodingerror/i.test(rawMsg)
          ? locale === 'id'
            ? 'Video ini tidak memiliki track suara atau format audionya belum didukung browser. Pilih video yang ada suaranya.'
            : 'This video has no readable audio track or uses an unsupported audio codec. Please choose a narrated video.'
          : rawMsg;
      setErrorBanner(msg);
      setToastError(msg);
      setStatusMessage(msg);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      return;
    }

    setErrorBanner(null);
    setDownloadUrl(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        try {
          const decoded = await decodeMediaToAudio(blob);
          if (decoded.durationSec < 3 || decoded.durationSec > 300) {
            setErrorBanner(
              locale === 'id'
                ? 'Rekaman minimal 3 detik dan maksimal 5 menit.'
                : 'Recording must be between 3 seconds and 5 minutes.'
            );
            return;
          }
          setAudioBuffer(decoded.audioBuffer);
          setEnvelope60Hz(decoded.envelope60Hz);
          setWavBlob(decoded.wavBlob);
          setDurationSec(decoded.durationSec);
          setMediaName(`mic-recording-${Math.round(decoded.durationSec)}s.wav`);
          setStatusMessage(
            locale === 'id'
              ? `Rekaman siap (${decoded.durationSec.toFixed(1)} detik).`
              : `Recording ready (${decoded.durationSec.toFixed(1)}s).`
          );
        } catch (err) {
          setErrorBanner(err instanceof Error ? err.message : 'Failed to process mic audio');
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorBanner(
        locale === 'id'
          ? 'Izin mikrofon ditolak atau tidak tersedia.'
          : 'Microphone permission denied or unavailable.'
      );
    }
  };

  const handleFaceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3 - faceStickers.length);
    for (const file of files) {
      const dataUrl = await processFaceStickerImage(file);
      if (dataUrl) {
        setFaceStickers((prev) => [
          ...prev.slice(0, 2),
          { id: crypto.randomUUID(), name: file.name, dataUrl },
        ]);
      }
    }
  };

  const handleTranscribeOnly = async () => {
    if (!wavBlob || durationSec < 3) {
      setErrorBanner(
        locale === 'id' ? 'Masukkan audio 3 detik–5 menit dulu.' : 'Add 3s–5m audio first.'
      );
      return;
    }
    if (!voucherInfo?.code) {
      setErrorBanner(
        locale === 'id' ? 'Masukkan & pakai kode voucher aktif terlebih dahulu.' : 'Apply an active voucher first.'
      );
      return;
    }

    setTranscribing(true);
    setErrorBanner(null);
    try {
      const fd = new FormData();
      fd.append('audio', new File([wavBlob], 'voice.wav', { type: 'audio/wav' }));
      fd.append('voucherCode', voucherInfo.code);
      fd.append('themeSlug', activeTheme.slug);
      fd.append('language', spokenLang);
      fd.append('manualTranscript', manualTranscript);
      fd.append('audioDurationSec', String(Math.ceil(durationSec)));
      fd.append('mode', 'transcribe_only');

      const res = await fetch('/api/generate-scenes', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Transcription failed');

      setManualTranscript(data.transcript || '');
      setWords(data.words || []);
      setStatusMessage(
        locale === 'id'
          ? 'Subtitle dihasilkan! Silakan edit kata sebelum render final.'
          : 'Subtitles generated! Edit words freely before final render.'
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Transcription error');
    } finally {
      setTranscribing(false);
    }
  };

  const handleGenerateAndExport = async () => {
    if (!compat?.isSupported) {
      setErrorBanner(
        locale === 'id'
          ? 'Browser ini belum mendukung WebCodecs/WebGL2. Gunakan Chrome, Edge, atau Safari terbaru.'
          : 'This browser lacks WebCodecs/WebGL2. Please use Chrome, Edge, or Safari.'
      );
      return;
    }
    if (!audioBuffer || !wavBlob || durationSec < 3) {
      setErrorBanner(
        locale === 'id'
          ? 'Silakan rekam suara atau pilih file audio/video (3 detik – 5 menit).'
          : 'Please record voice or upload an audio/video file (3s – 5 min).'
      );
      return;
    }
    if (!voucherInfo?.code) {
      setErrorBanner(
        locale === 'id'
          ? 'Masukkan kode voucher (atau coba PG-DEMO1-2026A di mode sandbox).'
          : 'Enter an active voucher code (or try PG-DEMO1-2026A in sandbox mode).'
      );
      return;
    }

    stopPreviewPlayback();
    setRendering(true);
    setRenderProgress(4);
    setErrorBanner(null);
    setToastError(null);
    setDownloadUrl(null);

    try {
      setStatusMessage(
        locale === 'id'
          ? 'Menyusun adegan AI & timestamp kata...'
          : 'Generating AI scene graph & word timestamps...'
      );

      const fd = new FormData();
      fd.append('audio', new File([wavBlob], 'voice.wav', { type: 'audio/wav' }));
      fd.append('voucherCode', voucherInfo.code);
      fd.append('themeSlug', activeTheme.slug);
      fd.append('language', spokenLang);
      fd.append('manualTranscript', manualTranscript);
      fd.append('audioDurationSec', String(Math.ceil(durationSec)));
      fd.append('mode', 'full_scenes');

      const res = await fetch('/api/generate-scenes', { method: 'POST', body: fd });
      let data: {
        error?: string;
        remainingSeconds?: number;
        words?: WordTimestamp[];
        scenes?: SceneBeat[];
        transcript?: string;
      } = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server returned HTTP ${res.status} (${res.statusText || 'Invalid JSON'})`);
      }

      if (typeof data.remainingSeconds === 'number') {
        setVoucherInfo((prev) =>
          prev
            ? {
                ...prev,
                remainingSeconds: data.remainingSeconds!,
                status: data.remainingSeconds! <= 0 ? 'DEPLETED' : 'ACTIVE',
              }
            : prev
        );
      }

      if (!res.ok) {
        throw new Error(data.error || `Scene generation failed (HTTP ${res.status})`);
      }

      const nextWords: WordTimestamp[] = data.words || [];
      const nextScenes: SceneBeat[] = data.scenes || [];
      setWords(nextWords);
      setScenes(nextScenes);
      if (data.transcript && !manualTranscript) {
        setManualTranscript(data.transcript);
      }

      const effectiveSubtitles =
        activeTheme.engineType === 'video_overlay' ? showSubtitles : true;

      const mp4Blob = await exportVideoToMp4({
        theme: activeTheme,
        audioBuffer,
        envelope60Hz,
        durationSec,
        fps,
        words: nextWords,
        scenes: nextScenes,
        faceStickerUrls: activeTheme.supportsFacePhotos
          ? faceStickers.map((f) => f.dataUrl)
          : [],
        videoUrl: activeTheme.engineType === 'video_overlay' ? videoUrl : null,
        showSubtitles: effectiveSubtitles,
        onProgress: (pct, label) => {
          setRenderProgress(pct);
          setStatusMessage(label);
        },
      });

      const url = URL.createObjectURL(mp4Blob);
      setDownloadUrl(url);
      setRenderProgress(100);
      setStatusMessage(
        locale === 'id'
          ? 'Video MP4 1080x1920 selesai! Siap diunduh.'
          : '1080x1920 MP4 video complete! Ready to download.'
      );
    } catch (err) {
      const exactError =
        err instanceof Error ? err.message : 'Unexpected error during video generation.';
      setErrorBanner(exactError);
      setToastError(exactError);
      setStatusMessage(exactError);
    } finally {
      setRendering(false);
    }
  };

  const completedSteps = [
    Boolean(voucherInfo && voucherInfo.status === 'ACTIVE'),
    Boolean(audioBuffer),
    Boolean(downloadUrl),
  ];

  const guideSteps =
    activeTheme.engineType === 'video_overlay'
      ? locale === 'id'
        ? [
            'Masukkan kode voucher (atau beli paket via QRIS).',
            'Pilih videomu yang ada narasi atau obrolannya, maks 5 menit.',
            'Atur subtitle opsional — matikan bila videomu sudah punya subtitle sendiri.',
            'Ketuk Buat video dan tetap di halaman ini sampai siap diunduh.',
          ]
        : [
            'Enter your voucher code (or top up via QRIS).',
            'Choose your narrated video (max 5 minutes).',
            'Adjust optional subtitles — turn off if your video already has captions.',
            'Tap Make video and stay on this page until your MP4 is ready.',
          ]
      : locale === 'id'
        ? [
            'Pakai kode voucher aktif atau beli paket menit via QRIS.',
            'Rekam suara langsung atau unggah audio/video (3 detik–5 menit).',
            'Atur subtitle opsional, FPS (24/30/60), dan bahasa ujaran.',
            'Klik "Buat video" untuk render 1080x1920 MP4 langsung di browser.',
          ]
        : [
            'Apply an active voucher code or top up via Midtrans QRIS.',
            'Record from mic or upload an audio/video file (3s–5 min).',
            'Optionally edit subtitles, pick FPS (24/30/60), and spoken language.',
            'Click "Make video" to export crisp 1080x1920 MP4 in your browser.',
          ];

  return (
    <div className="min-h-screen pb-28 text-[#F8FAFC]">
      {/* Top Playground Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0E14]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#161C28] text-slate-300 transition hover:border-blue-500/40 hover:text-white"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-extrabold text-white sm:text-base">
                AnimasiKu Playground
              </h1>
              <div className="flex items-center gap-1.5 pt-0.5">
                {completedSteps.map((done, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-6 rounded-full transition-all ${
                      done ? 'bg-[#3B82F6] shadow-[0_0_8px_#3B82F6]' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Active Theme Switcher Dropdown */}
            <div className="relative">
              <select
                value={activeTheme.slug}
                onChange={(e) => handleThemeSelect(e.target.value)}
                aria-label="Select theme"
                className="appearance-none rounded-full border border-white/15 bg-[#161C28] py-2 pl-4 pr-9 text-xs font-semibold text-white outline-none transition hover:border-blue-500/50 focus:border-blue-500 sm:text-sm"
              >
                {THEMES.map((t) => (
                  <option key={t.slug} value={t.slug} className="bg-[#0B0E14] text-white">
                    {t.category} — {t.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-400" />
            </div>

            <NavbarLocaleSwitch locale={locale} onChange={handleLocaleChange} />
          </div>
        </div>
      </header>

      {/* Browser Compatibility Warning Banner */}
      {compat && !compat.isSupported && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-bold text-amber-100">
                  {locale === 'id'
                    ? 'Browser ini tidak mendukung ekspor video WebCodecs / WebGL2.'
                    : 'Your browser does not fully support WebCodecs / WebGL2 export.'}
                </p>
                <p className="mt-0.5 text-xs text-amber-200/80">{compat.issues.join(' ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Split-Screen Workspace */}
      <main className="mx-auto mt-6 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN: Live 9:16 Stage & Quick Guide */}
          <div className="space-y-5 lg:col-span-5">
            <div className="lumio-glass rounded-2xl p-4">
              <div className="mx-auto max-w-[320px]">
                <LiveStagePreview
                  theme={activeTheme}
                  locale={locale}
                  externalTimeSec={audioBuffer ? previewTimeSec : undefined}
                  externalDurationSec={audioBuffer ? durationSec : undefined}
                  externalAmplitude={audioBuffer ? previewAmplitude : undefined}
                  externalWords={words}
                  externalScenes={scenes}
                  faceStickerUrls={faceStickers.map((f) => f.dataUrl)}
                  videoUrl={activeTheme.engineType === 'video_overlay' ? videoUrl : null}
                  showSubtitles={
                    activeTheme.engineType === 'video_overlay' ? showSubtitles : true
                  }
                  interactiveSampleMode={!audioBuffer}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={
                    isPlayingPreview
                      ? stopPreviewPlayback
                      : audioBuffer
                        ? () =>
                            playBufferPreview(
                              audioBuffer,
                              envelope60Hz,
                              durationSec,
                              words,
                              scenes
                            )
                        : handleLoadSamplePreview
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-blue-500/40 bg-blue-500/15 px-4 py-2 text-xs font-bold text-blue-300 transition hover:bg-blue-500/25 hover:text-white"
                >
                  {isPlayingPreview ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>{locale === 'id' ? 'Hentikan pratinjau' : 'Stop preview'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {audioBuffer
                          ? locale === 'id'
                            ? 'Putar pratinjau audio'
                            : 'Play audio preview'
                          : locale === 'id'
                            ? 'Lihat contoh'
                            : 'Preview sample'}
                      </span>
                    </>
                  )}
                </button>

                {compat && (
                  <span className="text-[11px] text-slate-400">
                    GPU: {compat.benchmarkMs}ms · Rec {compat.recommendedFps} FPS
                  </span>
                )}
              </div>
            </div>

            {/* Best For & 4 Guide Steps */}
            <div className="lumio-glass rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                {locale === 'id' ? 'Cocok untuk' : 'Best for'}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(locale === 'id' ? activeTheme.bestForId : activeTheme.bestFor).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-[#0B0E14]/70 px-3 py-1 text-xs font-medium text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <ol className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
                {guideSteps.map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5 text-xs text-[#94A3B8]">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-[10px] font-bold text-blue-300">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* RIGHT COLUMN: Configuration Controls */}
          <div className="space-y-5 lg:col-span-7">
            {/* 1. Voucher Panel */}
            <section className="lumio-glass rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-blue-400" />
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    {locale === 'id' ? 'Voucher Menit Video' : 'Prepaid Video Voucher'}
                  </h2>
                </div>
                {voucherInfo && (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      voucherInfo.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-red-500/15 text-red-300'
                    }`}
                  >
                    {formatDurationCompact(voucherInfo.remainingSeconds)} · {voucherInfo.status}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="PG-XXXXX-XXXXX"
                  className="flex-1 rounded-xl border border-white/10 bg-[#0B0E14]/90 px-4 py-2.5 font-mono text-sm text-white placeholder-slate-500 outline-none transition focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={voucherLoading}
                  onClick={() => applyVoucherCode(voucherInput)}
                  className="rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(29,99,255,0.3)] transition hover:brightness-110 disabled:opacity-50"
                >
                  {voucherLoading ? '...' : locale === 'id' ? 'Pakai' : 'Apply'}
                </button>
              </div>

              <p className="mt-2 text-[11px] text-slate-400">
                {locale === 'id'
                  ? 'Mode sandbox lokal: bisa coba kode demo PG-DEMO1-2026A atau beli voucher simulasi QRIS di bawah.'
                  : 'Local sandbox tip: try demo code PG-DEMO1-2026A or test simulated QRIS checkout below.'}
              </p>

              {voucherError && (
                <p className="mt-2 text-xs font-medium text-red-400">{voucherError}</p>
              )}

              {/* Expandable Buy Voucher Accordion */}
              <div className="mt-4 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setBuyAccordionOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-bold text-[#60A5FA] hover:text-blue-300"
                >
                  <span>
                    {locale === 'id'
                      ? 'Belum punya kode? Beli voucher QRIS instan'
                      : 'Need a code? Buy instant QRIS voucher'}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      buyAccordionOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {buyAccordionOpen && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {VOUCHER_PACKAGE_LIST.map((pkg) => (
                      <button
                        key={pkg.key}
                        type="button"
                        disabled={Boolean(compat && !compat.isSupported)}
                        onClick={() => setPurchasePkg(pkg.key)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          pkg.highlighted
                            ? 'border-blue-500/60 bg-blue-600/15 hover:bg-blue-600/25'
                            : 'border-white/10 bg-[#0B0E14]/70 hover:border-blue-500/40'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <p className="text-xs font-bold text-[#60A5FA]">
                          {pkg.minutes} {locale === 'id' ? 'menit' : 'min'}
                        </p>
                        <p className="mt-1 text-base font-extrabold text-white">
                          {formatIdr(pkg.priceIdr)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {locale === 'id' ? 'Berlaku' : 'Valid'} {pkg.validDays}{' '}
                          {locale === 'id' ? 'hari' : 'days'}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 2. Dynamic Media Input: Category A (Video Edit) vs Category C (Voice Over) */}
            {activeTheme.engineType === 'video_overlay' ? (
              <section className="lumio-glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-blue-400" />
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      {locale === 'id'
                        ? 'Video Kamu · Maks 5 Menit'
                        : 'Your Video · Max 5 Min'}
                    </h2>
                  </div>
                  {durationSec > 0 && (
                    <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-300">
                      {durationSec.toFixed(1)}s
                    </span>
                  )}
                </div>

                <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-3.5 text-sm font-bold text-white transition hover:border-blue-400 hover:bg-blue-500/20">
                  <Film className="h-4 w-4 text-blue-400" />
                  <span>{locale === 'id' ? 'Pilih video' : 'Choose video'}</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFilePicked}
                    className="hidden"
                  />
                </label>

                <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                  {locale === 'id'
                    ? 'Video apa pun yang ada narasi atau obrolannya, sampai 5 menit: satu orang, podcast beberapa orang, vlog, tutorial, atau rekaman dengan voice over. Perangkatmu membuat salinan ringan dan memakai suaranya sebagai voice over; berkas asli tidak diubah dan tidak dikirim ke mana pun.'
                    : 'Any video with narration or conversation up to 5 minutes: solo talking head, multi-host podcast, vlog, tutorial, or voiceover clip. Your device keeps the original video locally without uploading it anywhere.'}
                </p>

                {mediaName && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0E14]/60 px-3.5 py-2 text-xs text-slate-300">
                    <span className="truncate">{mediaName}</span>
                    <span className="ml-2 shrink-0 text-emerald-400">
                      {locale === 'id' ? 'Siap overlay lokal' : 'Ready locally'}
                    </span>
                  </div>
                )}

                {/* Subtitle On/Off Toggle Switch */}
                <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0B0E14]/65 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-white sm:text-sm">Subtitle</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#94A3B8]">
                      {locale === 'id'
                        ? 'Kata-kata yang mengikuti suaramu. Matikan bila videomu sudah punya subtitle sendiri'
                        : 'Word-synced captions following your voice. Turn off if your video already has subtitles'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showSubtitles}
                    aria-label="Toggle subtitles"
                    onClick={() => setShowSubtitles((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
                      showSubtitles
                        ? 'border-blue-400 bg-[#1D63FF]'
                        : 'border-white/15 bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                        showSubtitles ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </section>
            ) : (
              <section className="lumio-glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileAudio className="h-4 w-4 text-blue-400" />
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      {locale === 'id'
                        ? 'Voice Over · Maks 5 Menit'
                        : 'Voice Over · Max 5 Min'}
                    </h2>
                  </div>
                  {durationSec > 0 && (
                    <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-300">
                      {durationSec.toFixed(1)}s
                    </span>
                  )}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                      isRecording
                        ? 'border-red-500 bg-red-500/20 text-red-200 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
                        : 'border-white/10 bg-[#0B0E14]/70 text-white hover:border-blue-500/40'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-4 w-4 fill-current" />
                        <span>
                          {locale === 'id' ? 'Stop Rekam' : 'Stop Rec'} ({recordSeconds}s)
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 text-blue-400" />
                        <span>{locale === 'id' ? 'Rekam Mikrofon' : 'Record Mic'}</span>
                      </>
                    )}
                  </button>

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0B0E14]/70 px-4 py-3 text-sm font-bold text-white transition hover:border-blue-500/40">
                    <Film className="h-4 w-4 text-blue-400" />
                    <span>{locale === 'id' ? 'Pilih File Audio / Video' : 'Upload Audio / Video'}</span>
                    <input
                      type="file"
                      accept="audio/*,video/*"
                      onChange={handleFilePicked}
                      className="hidden"
                    />
                  </label>
                </div>

                {mediaName && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0E14]/60 px-3.5 py-2 text-xs text-slate-300">
                    <span className="truncate">{mediaName}</span>
                    <span className="ml-2 shrink-0 text-emerald-400">
                      {locale === 'id' ? 'Audio diekstrak lokal' : 'Extracted locally'}
                    </span>
                  </div>
                )}
              </section>
            )}

            {/* 3. Category B: Conditional Face Stickers (when supportsFacePhotos === true) */}
            {activeTheme.supportsFacePhotos && (
              <section className="lumio-glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImagePlus className="h-4 w-4 text-blue-400" />
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      {locale === 'id'
                        ? 'Fotomu di video · Maks 3'
                        : 'Your Photos in Video · Max 3'}
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">{faceStickers.length}/3</span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {locale === 'id'
                    ? 'Latar belakang foto dipotong otomatis di browser tanpa diunggah ke server.'
                    : 'Backgrounds are trimmed locally in your browser with zero server uploads.'}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {faceStickers.map((sticker) => (
                    <div
                      key={sticker.id}
                      className="relative h-16 w-16 overflow-hidden rounded-full border border-blue-400/50 bg-[#0B0E14]"
                    >
                      <img
                        src={sticker.dataUrl}
                        alt={sticker.name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFaceStickers((prev) => prev.filter((s) => s.id !== sticker.id))
                        }
                        aria-label="Remove sticker"
                        className="absolute bottom-0 right-0 rounded-full bg-red-600 p-1 text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {faceStickers.length < 3 && (
                    <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border border-dashed border-blue-500/50 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20">
                      <ImagePlus className="h-5 w-5" />
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFaceUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </section>
            )}

            {/* 4. Subtitle / Transcript Helper (Optional) */}
            <section className="lumio-glass rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-blue-400" />
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    {locale === 'id'
                      ? 'Bantuan Subtitle / Transkrip (Opsional)'
                      : 'Subtitle / Transcript Helper (Optional)'}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={transcribing || !wavBlob}
                  onClick={handleTranscribeOnly}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-blue-500/15 px-3.5 py-1.5 text-xs font-bold text-blue-300 transition hover:bg-blue-500/25 disabled:opacity-40"
                >
                  {transcribing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{locale === 'id' ? 'Hasilkan subtitle' : 'Generate subtitles'}</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={manualTranscript}
                onChange={(e) => setManualTranscript(e.target.value)}
                placeholder={
                  locale === 'id'
                    ? 'Tempel lirik atau naskah (mendukung ejaan Indonesia, Inggris, Melayu, Jawa, Sunda)...'
                    : 'Paste lyrics or script (supports ID, EN, MS, Javanese, Sundanese spelling)...'
                }
                className="mt-3 w-full rounded-xl border border-white/10 bg-[#0B0E14]/90 p-3 text-xs leading-relaxed text-white placeholder-slate-500 outline-none focus:border-blue-500 sm:text-sm"
              />
            </section>

            {/* 5. Video Settings (FPS & Spoken Language) */}
            <section className="lumio-glass rounded-2xl p-5">
              <h2 className="text-sm font-bold text-white sm:text-base">
                {locale === 'id' ? 'Pengaturan Video 1080x1920' : '1080x1920 Video Settings'}
              </h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#94A3B8]">Frame Rate (FPS)</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { value: 24, label: locale === 'id' ? '24 fps Sinematik' : '24 fps Cinematic' },
                        { value: 30, label: locale === 'id' ? '30 fps Standar' : '30 fps Standard' },
                        { value: 60, label: locale === 'id' ? '60 fps Super halus' : '60 fps Ultra' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFps(opt.value)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          fps === opt.value
                            ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_16px_rgba(29,99,255,0.4)]'
                            : 'border border-white/10 bg-[#0B0E14]/70 text-slate-300 hover:border-blue-500/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[#94A3B8]">
                    {locale === 'id' ? 'Bahasa Ujaran' : 'Spoken Language'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { code: 'id', label: 'Indonesia' },
                        { code: 'en', label: 'English' },
                        { code: 'ms', label: 'Melayu' },
                      ] as const
                    ).map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setSpokenLang(lang.code)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          spokenLang === lang.code
                            ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_16px_rgba(29,99,255,0.4)]'
                            : 'border border-white/10 bg-[#0B0E14]/70 text-slate-300 hover:border-blue-500/40'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {errorBanner && (
              <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200 sm:text-sm">
                {errorBanner}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Sticky Bottom Action Bar */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0B0E14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-200 sm:text-sm">{statusMessage}</p>
            {rendering && (
              <div className="mt-1.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#1D63FF] to-[#60A5FA] transition-all duration-150"
                  style={{ width: `${renderProgress}%` }}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {downloadUrl && (
              <a
                href={downloadUrl}
                download={`animasiku-${activeTheme.slug}-${fps}fps.mp4`}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-5 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>{locale === 'id' ? 'Unduh MP4' : 'Download MP4'}</span>
              </a>
            )}

            <button
              type="button"
              disabled={rendering}
              onClick={handleGenerateAndExport}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-7 py-2.5 text-sm font-bold text-white shadow-[0_0_28px_rgba(29,99,255,0.45)] transition hover:brightness-110 disabled:opacity-50"
            >
              {rendering ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{renderProgress}%</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{locale === 'id' ? 'Buat video' : 'Make video'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {toastError && (
        <div
          role="alert"
          className="fixed right-4 top-20 z-50 max-w-md rounded-2xl border border-red-500/50 bg-[#161C28]/95 px-4 py-3 text-xs text-red-200 shadow-2xl backdrop-blur-md sm:text-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <span>{toastError}</span>
            <button
              type="button"
              onClick={() => setToastError(null)}
              className="shrink-0 text-xs font-bold text-red-300 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <VoucherPurchaseModal
        open={purchasePkg !== null}
        packageKey={purchasePkg ?? '90_MIN'}
        locale={locale}
        onClose={() => setPurchasePkg(null)}
        onSettled={(code) => {
          setVoucherInput(code);
          void applyVoucherCode(code);
        }}
      />
    </div>
  );
}

