'use client';

import React from 'react';
import { Bot, Box, Building2, Layers, Mic2, Music4, Sparkles, Video } from 'lucide-react';
import type { ThemeConfig } from '@/themes/registry';

interface ThemeStageThumbnailProps {
  theme: ThemeConfig;
  locale: 'en' | 'id';
}

export function ThemeStageThumbnail({ theme, locale }: ThemeStageThumbnailProps) {
  const sampleText = locale === 'id' ? theme.sampleLineId : theme.sampleLineEn;
  const words = sampleText.split(' ').slice(0, 4);

  const renderVisualCore = () => {
    if (theme.slug === 'roblox_bot' || theme.slug === 'brick_duo') {
      return (
        <div className="relative flex w-full flex-col items-center justify-center gap-3 pt-4">
          <div className="flex items-end justify-center gap-5">
            {/* Host 1 Blocky Toy */}
            <div className="flex flex-col items-center">
              <div
                className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 shadow-lg"
                style={{
                  backgroundColor: theme.slug === 'brick_duo' ? '#FACC15' : '#FDE68A',
                }}
              >
                <div className="flex gap-2">
                  <span className="h-2 w-1.5 rounded-full bg-slate-900" />
                  <span className="h-2 w-1.5 rounded-full bg-slate-900" />
                </div>
              </div>
              <div
                className="mt-1 h-11 w-14 rounded-xl border border-white/15"
                style={{
                  backgroundColor: theme.slug === 'brick_duo' ? '#EF4444' : '#2563EB',
                }}
              />
            </div>

            {/* Host 2 Mini Bot / Second Brick */}
            <div className="flex flex-col items-center">
              <div
                className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-blue-400/40 shadow-lg"
                style={{
                  backgroundColor: theme.slug === 'brick_duo' ? '#FACC15' : '#334155',
                }}
              >
                <div className="flex gap-1.5 rounded-md bg-slate-950 px-1.5 py-1">
                  <span className="h-1.5 w-2 rounded-sm bg-blue-400 shadow-[0_0_8px_#60A5FA]" />
                  <span className="h-1.5 w-2 rounded-sm bg-blue-400 shadow-[0_0_8px_#60A5FA]" />
                </div>
              </div>
              <div
                className="mt-1 h-10 w-12 rounded-xl border border-white/15"
                style={{
                  backgroundColor: theme.slug === 'brick_duo' ? '#3B82F6' : '#475569',
                }}
              />
            </div>
          </div>

          {/* Studio Desk */}
          <div className="flex h-6 w-4/5 items-center justify-around rounded-lg border-t-2 border-blue-500 bg-slate-800/95 shadow-[0_0_24px_rgba(29,99,255,0.28)]">
            <Mic2 className="h-3.5 w-3.5 text-blue-300" />
            <span className="h-1.5 w-12 rounded-full bg-blue-500/50" />
            <Bot className="h-3.5 w-3.5 text-sky-300" />
          </div>
        </div>
      );
    }

    if (theme.slug === 'toy_city' || theme.slug === 'upgrade_city') {
      return (
        <div className="flex w-full items-end justify-center gap-2 px-4 pt-6">
          {[42, 68, 92, 58, 76].map((h, i) => (
            <div
              key={i}
              className="w-6 rounded-t-md border border-blue-400/30 bg-gradient-to-t from-slate-900 to-blue-600/60 shadow-[0_0_15px_rgba(59,130,246,0.25)]"
              style={{ height: `${h}px` }}
            />
          ))}
          <Building2 className="absolute top-12 h-8 w-8 text-blue-300/60" />
        </div>
      );
    }

    if (theme.engineType === '3d') {
      return (
        <div className="flex flex-col items-center justify-center gap-2 pt-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/40 bg-gradient-to-br from-blue-600/40 to-slate-900 shadow-[0_0_25px_rgba(29,99,255,0.3)]">
            <Box className="h-8 w-8 text-blue-300" />
          </div>
          <div className="h-4 w-3/4 rounded-lg border-t-2 border-blue-500 bg-slate-800/90" />
        </div>
      );
    }

    if (theme.engineType === '2d') {
      return (
        <div className="flex w-full flex-col items-center justify-center gap-3 px-4 pt-4">
          <div className="flex h-20 w-full items-center justify-center rounded-xl border border-white/10 bg-[#161C28]/85 p-3">
            {theme.slug === 'music_beat' ? (
              <Music4 className="h-9 w-9 text-blue-400" />
            ) : theme.slug === 'pastel_puff' ? (
              <Sparkles className="h-9 w-9 text-indigo-300" />
            ) : (
              <Layers className="h-9 w-9 text-sky-400" />
            )}
          </div>
          <div className="flex items-end gap-1">
            {[16, 28, 22, 34, 18, 26, 14].map((h, idx) => (
              <span
                key={idx}
                className="w-2 rounded-full bg-gradient-to-t from-[#1D63FF] to-[#60A5FA]"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
        </div>
      );
    }

    if (theme.slug === 'video_podcast') {
      return (
        <div className="flex w-full flex-col items-center justify-center gap-3 px-4 pt-5">
          <div className="flex h-24 w-full flex-col items-center justify-center rounded-xl border border-white/10 bg-slate-900/90 p-3">
            <div className="rounded-lg bg-white px-3 py-2 text-center shadow-lg">
              <p className="text-[11px] font-extrabold text-slate-900">
                {locale === 'id' ? 'Cerita lengkap' : 'Full breakdown'}
              </p>
              <p className="text-[9px] font-semibold text-blue-600">Story Telling</p>
            </div>
          </div>
          <div className="h-1.5 w-3/4 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-2/3 rounded-full bg-blue-500" />
          </div>
        </div>
      );
    }

    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 px-4 pt-5">
        <div className="relative flex h-24 w-full items-center justify-start rounded-xl border border-blue-500/25 bg-slate-900/90 p-3">
          <Video className="mx-auto h-9 w-9 text-blue-400/35" />
          <span className="absolute bottom-3 left-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-slate-900 shadow-md">
            {locale === 'id' ? '✦ Creator Kit' : '✦ Creator Kit'}
          </span>
        </div>
        <div className="h-1.5 w-3/4 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 rounded-full bg-blue-500" />
        </div>
      </div>
    );
  };

  return (
    <div className="relative flex aspect-[9/16] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#0B0E14] via-[#111622] to-[#090D16] p-3">
      {/* Radial ambient glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-36 opacity-50 blur-2xl"
        style={{
          background: `radial-gradient(circle at 50% 20%, ${theme.accentHex}, transparent 70%)`,
        }}
      />

      {/* Top micro header */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-full border border-white/10 bg-[#161C28]/85 px-2 py-0.5 text-[10px] font-semibold text-blue-300">
          #{String(theme.indexNumber).padStart(2, '0')}
        </span>
        <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">
          9:16
        </span>
      </div>

      {/* Stage Graphic */}
      <div className="relative z-10 flex flex-1 items-center justify-center">
        {renderVisualCore()}
      </div>

      {/* Word-Highlighted Subtitle Sample */}
      <div className="relative z-10 flex flex-wrap justify-center gap-1 pb-2">
        {words.map((word, idx) => (
          <span
            key={idx}
            className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
              idx === 1
                ? 'bg-[#1D63FF] text-white shadow-[0_0_12px_rgba(29,99,255,0.6)]'
                : 'bg-slate-900/90 text-slate-200'
            }`}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

