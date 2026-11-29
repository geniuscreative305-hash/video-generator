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
  videoUrl?: string | null;
  showSubtitles?: boolean;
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
  videoUrl = null,
  showSubtitles = true,
  className = '',
}: Motion2DRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    imagesRef.current = faceStickerUrls.map((url) => {
      const img = new Image();
      img.src = url;
      return img;
    });
  }, [faceStickerUrls]);

  useEffect(() => {
    if (!videoUrl) {
      videoRef.current = null;
      return;
    }

    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const redrawCurrent = () => {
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
        videoElement: video,
        showSubtitles,
        overlayOnly: false,
      });
    };

    video.addEventListener('loadeddata', redrawCurrent);
    video.addEventListener('seeked', redrawCurrent);
    videoRef.current = video;

    return () => {
      video.removeEventListener('loadeddata', redrawCurrent);
      video.removeEventListener('seeked', redrawCurrent);
      video.pause();
      video.removeAttribute('src');
      videoRef.current = null;
    };
  }, [videoUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
      const targetTime = timeSec % video.duration;
      if (Math.abs(video.currentTime - targetTime) > 0.04) {
        try {
          video.currentTime = targetTime;
        } catch {
          // Ignore seek errors while media initializes
        }
      }
    }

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
      videoElement: video,
      showSubtitles,
      overlayOnly: false,
    });
  }, [theme, timeSec, durationSec, amplitude, words, scenes, showSubtitles]);

  return (
    <canvas
      ref={canvasRef}
      width={540}
      height={960}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

