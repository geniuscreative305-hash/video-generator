'use client';

import React, { useEffect, useRef } from 'react';
import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat, WordTimestamp } from '@/lib/types';
import { drawMotionFrame } from '@/lib/motion2d-draw';

interface Motion2DRendererProps {
  theme: ThemeConfig;
  timeSec: number;
  durationSec: number;
  amplitude: number;
  words: WordTimestamp[];
  scenes: SceneBeat[];
  faceStickerUrls?: string[];
  className?: string;
}

export function Motion2DRenderer({
  theme,
  timeSec,
  durationSec,
  amplitude,
  words,
  scenes,
  faceStickerUrls = [],
  className = '',
}: Motion2DRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);

  useEffect(() => {
    imagesRef.current = faceStickerUrls.map((url) => {
      const img = new Image();
      img.src = url;
      return img;
    });
  }, [faceStickerUrls]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawMotionFrame(ctx, {
      width: canvas.width,
      height: canvas.height,
      theme,
      timeSec,
      durationSec,
      amplitude,
      words,
      scenes,
      faceStickerImages: imagesRef.current,
      overlayOnly: false,
    });
  }, [theme, timeSec, durationSec, amplitude, words, scenes]);

  return (
    <canvas
      ref={canvasRef}
      width={540}
      height={960}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

