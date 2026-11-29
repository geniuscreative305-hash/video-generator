import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat, WordTimestamp } from './types';

export interface MotionDrawContext {
  width: number;
  height: number;
  theme: ThemeConfig;
  timeSec: number;
  durationSec: number;
  amplitude: number;
  words: WordTimestamp[];
  scenes: SceneBeat[];
  faceStickerImages?: HTMLImageElement[];
  /** Uploaded user video element for video_overlay themes (video_podcast, creator_kit) */
  videoElement?: HTMLVideoElement | null;
  /** Toggle word-highlighted subtitles (defaults to true) */
  showSubtitles?: boolean;
  /** When true, skips opaque background fill so it can composite cleanly over a 3D WebGL canvas */
  overlayOnly?: boolean;
}

function findActiveBeat(scenes: SceneBeat[], timeMs: number): SceneBeat | null {
  for (const s of scenes) {
    if (timeMs >= s.startMs && timeMs <= s.endMs) {
      return s;
    }
  }
  return scenes[0] ?? null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

/**
 * Deterministic Canvas 2D renderer used identically by the live Motion2DRenderer
 * preview component and the 1080x1920 WebCodecs MP4 exporter.
 */
export function drawMotionFrame(
  ctx: CanvasRenderingContext2D,
  params: MotionDrawContext
): void {
  const {
    width,
    height,
    theme,
    timeSec,
    durationSec,
    amplitude,
    words,
    scenes,
    faceStickerImages = [],
    videoElement = null,
    showSubtitles = true,
    overlayOnly = false,
  } = params;

  const scale = width / 1080;
  const timeMs = timeSec * 1000;
  const activeBeat = findActiveBeat(scenes, timeMs);
  const hasReadyVideo =
    theme.engineType === 'video_overlay' &&
    Boolean(videoElement && videoElement.readyState >= 2 && videoElement.videoWidth > 0);

  if (!overlayOnly) {
    if (hasReadyVideo && videoElement) {
      // Scaled-cover draw of the user's uploaded video onto the 9:16 canvas
      const vw = videoElement.videoWidth;
      const vh = videoElement.videoHeight;
      const coverScale = Math.max(width / vw, height / vh);
      const drawW = vw * coverScale;
      const drawH = vh * coverScale;
      const drawX = (width - drawW) / 2;
      const drawY = (height - drawH) / 2;

      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(videoElement, drawX, drawY, drawW, drawH);

      // Subtle dark bottom/top cinematic vignette so overlays & captions remain legible
      const vignette = ctx.createLinearGradient(0, 0, 0, height);
      vignette.addColorStop(0, 'rgba(11, 14, 20, 0.42)');
      vignette.addColorStop(0.22, 'rgba(11, 14, 20, 0.05)');
      vignette.addColorStop(0.68, 'rgba(11, 14, 20, 0.12)');
      vignette.addColorStop(1, 'rgba(11, 14, 20, 0.65)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    } else {
      // 1. Background gradient ("Lumio Dark Glass" tailored per theme)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (theme.slug === 'pastel_puff') {
        bgGrad.addColorStop(0, '#0F172A');
        bgGrad.addColorStop(0.55, '#1E1B4B');
        bgGrad.addColorStop(1, '#0B0E14');
      } else {
        bgGrad.addColorStop(0, '#0B0E14');
        bgGrad.addColorStop(0.48, '#111622');
        bgGrad.addColorStop(1, '#090D16');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient radial glow orb reactive to audio amplitude
      const orbRadius = (360 + amplitude * 180) * scale;
      const radGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.34,
        10 * scale,
        width * 0.5,
        height * 0.34,
        orbRadius
      );
      radGrad.addColorStop(0, `${theme.accentHex}55`);
      radGrad.addColorStop(0.55, `${theme.secondaryHex}18`);
      radGrad.addColorStop(1, 'rgba(11, 14, 20, 0)');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle grid lines for geometric motion depth
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      const gridStep = 120 * scale;
      for (let x = 0; x < width; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // 2. Theme-specific Motion Graphic Visual Core
      if (theme.slug === 'music_beat') {
        // Audio-reactive concentric pulse rings
        const cx = width * 0.5;
        const cy = height * 0.38;
        for (let ring = 0; ring < 4; ring++) {
          const radius = (140 + ring * 68 + amplitude * (45 + ring * 20)) * scale;
          ctx.strokeStyle =
            ring % 2 === 0
              ? `rgba(59, 130, 246, ${0.48 - ring * 0.1})`
              : `rgba(96, 165, 250, ${0.35 - ring * 0.07})`;
          ctx.lineWidth = (5 - ring) * scale;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (theme.engineType === 'video_overlay') {
        // Sample studio speaker silhouette backdrop when no user video is uploaded yet
        const headX = width * 0.5;
        const headY = height * 0.34;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        ctx.beginPath();
        ctx.arc(headX, headY, 130 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(headX, headY + 260 * scale, 260 * scale, 180 * scale, 0, Math.PI, 0);
        ctx.fill();

        // Subtle studio microphone shape in foreground
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        drawRoundedRect(ctx, headX - 42 * scale, headY + 135 * scale, 84 * scale, 150 * scale, 36 * scale);
        ctx.fill();
      } else if (theme.slug === 'pastel_puff') {
        // Floating soft orbs
        for (let i = 0; i < 5; i++) {
          const ox = width * (0.2 + i * 0.15) + Math.sin(timeSec * 1.4 + i) * 35 * scale;
          const oy = height * (0.28 + (i % 2) * 0.14) + Math.cos(timeSec * 1.1 + i) * 28 * scale;
          const r = (95 + amplitude * 40) * scale;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(129, 140, 248, 0.22)' : 'rgba(186, 230, 253, 0.16)';
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // mgtext / story_pop / video_podcast fallback: Glass card + animated audio bars
        const cardW = 860 * scale;
        const cardH = 380 * scale;
        const cardX = (width - cardW) / 2;
        const cardY = height * 0.24;

        ctx.fillStyle = 'rgba(22, 28, 40, 0.8)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 2 * scale;
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36 * scale);
        ctx.fill();
        ctx.stroke();

        // Kinetic headline words inside glass card
        const headline =
          activeBeat?.kineticWords?.length
            ? activeBeat.kineticWords.join(' ').toUpperCase()
            : theme.name.toUpperCase();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `800 ${Math.round(58 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(headline, width * 0.5, cardY + cardH * 0.42, cardW - 80 * scale);

        // Reactive equalizer bars at bottom of glass card
        const barCount = 24;
        const barGap = 10 * scale;
        const totalBarW = cardW - 140 * scale;
        const barW = (totalBarW - (barCount - 1) * barGap) / barCount;
        const startX = cardX + 70 * scale;
        for (let b = 0; b < barCount; b++) {
          const wave = Math.abs(Math.sin(timeSec * 7.5 + b * 0.55));
          const barH = (18 + wave * 82 * Math.max(0.2, amplitude * 1.35)) * scale;
          const bx = startX + b * (barW + barGap);
          const by = cardY + cardH - 52 * scale - barH;
          ctx.fillStyle = b % 3 === 0 ? '#60A5FA' : '#1D63FF';
          drawRoundedRect(ctx, bx, by, barW, barH, 6 * scale);
          ctx.fill();
        }
      }
    }

    // Overlay callouts for Video Edit themes (works both on uploaded video and sample backdrop)
    if (theme.engineType === 'video_overlay') {
      const calloutText = activeBeat?.kineticWords?.length
        ? activeBeat.kineticWords.slice(0, 3).join(' ')
        : theme.name;

      if (theme.slug === 'video_podcast') {
        // Story Telling: crisp white editorial popup card
        const cardW = 680 * scale;
        const cardH = 190 * scale;
        const cardX = (width - cardW) / 2;
        const cardY = height * 0.28;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28 * scale);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = `800 ${Math.round(44 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(calloutText, width * 0.5, cardY + cardH / 2, cardW - 56 * scale);
      } else {
        // Creator Kit: sleek floating white/blue creator badge pill
        ctx.font = `800 ${Math.round(36 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        const textW = Math.min(720 * scale, ctx.measureText(calloutText).width + 72 * scale);
        const pillX = 74 * scale;
        const pillY = height * 0.55;
        const pillH = 74 * scale;

        ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
        ctx.lineWidth = 2 * scale;
        drawRoundedRect(ctx, pillX, pillY, textW, pillH, 37 * scale);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(calloutText, pillX + textW / 2, pillY + pillH / 2, textW - 36 * scale);
      }
    }
  }

  // 3. Face Stickers Overlay (if uploaded and theme supportsFacePhotos)
  if (faceStickerImages.length > 0) {
    faceStickerImages.forEach((img, idx) => {
      if (!img.complete || img.naturalWidth === 0) return;
      const angle = timeSec * 1.6 + idx * ((Math.PI * 2) / faceStickerImages.length);
      const orbitR = 230 * scale;
      const stickerSize = (185 + amplitude * 42) * scale;
      const sx = width * 0.5 + Math.cos(angle) * orbitR - stickerSize / 2;
      const sy = height * 0.36 + Math.sin(angle * 0.85) * 110 * scale - stickerSize / 2;

      ctx.save();
      ctx.translate(sx + stickerSize / 2, sy + stickerSize / 2);
      ctx.rotate(Math.sin(timeSec * 4 + idx) * 0.14 * Math.max(0.35, amplitude));
      ctx.drawImage(img, -stickerSize / 2, -stickerSize / 2, stickerSize, stickerSize);
      ctx.restore();
    });
  }

  // 4. Top Theme Micro-Badge & Retention Progress Bar
  const progress = durationSec > 0 ? Math.min(1, Math.max(0, timeSec / durationSec)) : 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(60 * scale, 54 * scale, width - 120 * scale, 8 * scale);
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(60 * scale, 54 * scale, (width - 120 * scale) * progress, 8 * scale);

  // 5. Word-Highlighted Kinetic Subtitles (Lower Safe Zone for TikTok / Reels)
  if (showSubtitles) {
    drawWordSubtitles(ctx, { width, height, scale, timeMs, words, activeBeat });
  }
}

function drawWordSubtitles(
  ctx: CanvasRenderingContext2D,
  opts: {
    width: number;
    height: number;
    scale: number;
    timeMs: number;
    words: WordTimestamp[];
    activeBeat: SceneBeat | null;
  }
): void {
  const { width, height, scale, timeMs, words, activeBeat } = opts;

  // Group words in chunks of 4 words around the current timestamp
  let chunk: WordTimestamp[] = [];
  if (words.length > 0) {
    let activeIdx = words.findIndex((w) => timeMs >= w.startMs && timeMs <= w.endMs);
    if (activeIdx === -1) {
      activeIdx = words.findIndex((w) => w.startMs > timeMs);
      if (activeIdx === -1) activeIdx = words.length - 1;
      else if (activeIdx > 0) activeIdx -= 1;
    }
    const groupStart = Math.floor(activeIdx / 4) * 4;
    chunk = words.slice(groupStart, groupStart + 4);
  } else if (activeBeat?.kineticWords?.length) {
    chunk = activeBeat.kineticWords.map((word) => ({
      word,
      startMs: activeBeat.startMs,
      endMs: activeBeat.endMs,
    }));
  }

  if (chunk.length === 0) return;

  const fontSize = Math.round(52 * scale);
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = 18 * scale;
  const padX = 22 * scale;
  const pillH = 82 * scale;

  const widths = chunk.map((w) => ctx.measureText(w.word).width + padX * 2);
  const totalW = widths.reduce((acc, v) => acc + v, 0) + gap * (chunk.length - 1);

  // Wrap cleanly if wider than 920px scaled
  const maxRowW = 920 * scale;
  const rows: { items: WordTimestamp[]; itemWidths: number[]; rowWidth: number }[] = [];
  if (totalW <= maxRowW) {
    rows.push({ items: chunk, itemWidths: widths, rowWidth: totalW });
  } else {
    const mid = Math.ceil(chunk.length / 2);
    const r1 = chunk.slice(0, mid);
    const w1 = widths.slice(0, mid);
    const r2 = chunk.slice(mid);
    const w2 = widths.slice(mid);
    rows.push({
      items: r1,
      itemWidths: w1,
      rowWidth: w1.reduce((a, b) => a + b, 0) + gap * Math.max(0, r1.length - 1),
    });
    if (r2.length > 0) {
      rows.push({
        items: r2,
        itemWidths: w2,
        rowWidth: w2.reduce((a, b) => a + b, 0) + gap * Math.max(0, r2.length - 1),
      });
    }
  }

  const baseY = height * 0.74;
  rows.forEach((row, rIdx) => {
    let curX = (width - row.rowWidth) / 2;
    const cy = baseY + rIdx * (pillH + 16 * scale);

    row.items.forEach((item, i) => {
      const boxW = row.itemWidths[i];
      const isActive = timeMs >= item.startMs && timeMs <= item.endMs;

      ctx.fillStyle = isActive ? '#1D63FF' : 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = isActive ? '#60A5FA' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2.5 * scale;
      drawRoundedRect(ctx, curX, cy - pillH / 2, boxW, pillH, 22 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive ? '#FFFFFF' : '#E2E8F0';
      ctx.textAlign = 'center';
      ctx.fillText(item.word, curX + boxW / 2, cy + 2 * scale);

      curX += boxW + gap;
    });
  });
}

