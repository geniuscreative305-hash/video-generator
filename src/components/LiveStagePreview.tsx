'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Volume2, VolumeX, Play } from 'lucide-react';
import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat, WordTimestamp } from '@/lib/types';
import { Motion2DRenderer } from '@/components/engine/Motion2DRenderer';
import { buildDeterministicScenes, buildWordTimestampsFromText } from '@/lib/ai-pipeline';

const ThreeSceneRenderer = dynamic(
  () => import('@/components/engine/ThreeSceneRenderer').then((m) => m.ThreeSceneRenderer),
  {
    ssr: false,
    loading: () => (
      <div className="skeleton-shimmer flex h-full w-full items-center justify-center bg-[#0B0E14] text-xs text-slate-400">
        Loading 3D Stage...
      </div>
    ),
  }
);

interface LiveStagePreviewProps {
  theme: ThemeConfig;
  locale: 'en' | 'id';
  /** External playback override (used inside Playground) */
  externalTimeSec?: number;
  externalDurationSec?: number;
  externalAmplitude?: number;
  externalWords?: WordTimestamp[];
  externalScenes?: SceneBeat[];
  faceStickerUrls?: string[];
  videoUrl?: string | null;
  showSubtitles?: boolean;
  /** When true, runs an autonomous subtle preview loop and allows click-to-play demo sound */
  interactiveSampleMode?: boolean;
  showAudioButton?: boolean;
}

export function LiveStagePreview({
  theme,
  locale,
  externalTimeSec,
  externalDurationSec,
  externalAmplitude,
  externalWords,
  externalScenes,
  faceStickerUrls = [],
  videoUrl = null,
  showSubtitles = true,
  interactiveSampleMode = false,
  showAudioButton = false,
}: LiveStagePreviewProps) {
  const [sampleTime, setSampleTime] = useState(0.4);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const demoDuration = 4.5;
  const demoLine = locale === 'id' ? theme.sampleLineId : theme.sampleLineEn;

  const fallbackWords = useMemo(
    () => buildWordTimestampsFromText(demoLine, demoDuration),
    [demoLine]
  );

  const fallbackScenes = useMemo(
    () => buildDeterministicScenes(fallbackWords, theme, demoDuration),
    [fallbackWords, theme]
  );

  useEffect(() => {
    if (!interactiveSampleMode) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (audioPlaying || theme.engineType !== '3d') {
        setSampleTime((prev) => (prev + dt) % demoDuration);
      } else {
        setSampleTime((prev) => (prev + dt * 0.65) % demoDuration);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [interactiveSampleMode, audioPlaying, theme.engineType]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const toggleDemoAudio = async () => {
    if (audioPlaying) {
      setAudioPlaying(false);
      if (audioCtxRef.current) {
        await audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      setAudioPlaying(true);
      setSampleTime(0);

      // Synthesize crisp rhythmic vocal-like preview pulse matching the theme beat
      const notes = [240, 290, 320, 260, 350, 280, 330, 300];
      notes.forEach((freq, idx) => {
        const start = ctx.currentTime + idx * 0.48;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(920, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });

      timerRef.current = window.setTimeout(() => {
        setAudioPlaying(false);
        ctx.close().catch(() => undefined);
        audioCtxRef.current = null;
      }, 4200);
    } catch {
      setAudioPlaying(false);
    }
  };

  const activeTime = externalTimeSec ?? sampleTime;
  const activeDuration = externalDurationSec ?? demoDuration;
  const activeAmplitude =
    externalAmplitude ??
    Math.min(1, Math.max(0.15, Math.abs(Math.sin(activeTime * 7.2)) * 0.85));
  const activeWords =
    externalWords && externalWords.length > 0 ? externalWords : fallbackWords;
  const activeScenes =
    externalScenes && externalScenes.length > 0 ? externalScenes : fallbackScenes;

  return (
    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0E14]">
      {theme.engineType === '3d' ? (
        <ThreeSceneRenderer
          theme={theme}
          timeSec={activeTime}
          durationSec={activeDuration}
          amplitude={activeAmplitude}
          words={activeWords}
          scenes={activeScenes}
        />
      ) : (
        <Motion2DRenderer
          theme={theme}
          timeSec={activeTime}
          durationSec={activeDuration}
          amplitude={activeAmplitude}
          words={activeWords}
          scenes={activeScenes}
          faceStickerUrls={faceStickerUrls}
          videoUrl={videoUrl}
          showSubtitles={showSubtitles}
        />
      )}

      {showAudioButton && (
        <button
          type="button"
          onClick={toggleDemoAudio}
          className="absolute right-3 top-6 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#161C28]/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all duration-200 hover:border-blue-400/60 hover:bg-blue-600/80"
        >
          {audioPlaying ? (
            <>
              <Volume2 className="h-3.5 w-3.5 text-blue-300" />
              <span>{locale === 'id' ? 'Aktif' : 'Playing'}</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5 text-slate-300" />
              <Play className="h-3 w-3 fill-current text-blue-400" />
            </>
          )}
        </button>
      )}
    </div>
  );
}

