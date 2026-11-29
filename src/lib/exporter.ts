import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat, TargetFps, WordTimestamp } from './types';
import { sampleEnvelopeAt, scheduleSfxInContext } from './audio-utils';
import { drawMotionFrame } from './motion2d-draw';
import { createDeterministicThreeStage } from './three-stage';

export interface ExportVideoOptions {
  theme: ThemeConfig;
  audioBuffer: AudioBuffer;
  envelope60Hz: Float32Array;
  durationSec: number;
  fps: TargetFps;
  words: WordTimestamp[];
  scenes: SceneBeat[];
  faceStickerUrls?: string[];
  videoUrl?: string | null;
  showSubtitles?: boolean;
  onProgress?: (percent: number, stageLabel: string) => void;
}

const H264_CODECS = [
  'avc1.42002a', // Baseline Level 4.2 (1080p60)
  'avc1.4d002a', // Main Level 4.2
  'avc1.64002a', // High Level 4.2
  'avc1.42001f', // Baseline Level 3.1 fallback
];

async function pickSupportedVideoCodec(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<string> {
  for (const codec of H264_CODECS) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (check.supported) {
        return codec;
      }
    } catch {
      // Try next codec profile
    }
  }
  return 'avc1.42002a';
}

function findBeatAtMs(scenes: SceneBeat[], timeMs: number): SceneBeat | null {
  for (const beat of scenes) {
    if (timeMs >= beat.startMs && timeMs <= beat.endMs) {
      return beat;
    }
  }
  return scenes[0] ?? null;
}

async function loadFaceImages(urls: string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    urls.map(
      (url) =>
        new Promise<HTMLImageElement>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(img);
          img.src = url;
        })
    )
  );
}

async function loadVideoElement(videoUrl: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const onLoaded = () => {
      cleanup();
      resolve(video);
    };
    const onError = () => {
      cleanup();
      reject(new Error('Failed to load uploaded video file for frame compositing.'));
    };
    const cleanup = () => {
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onError);
    };

    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('error', onError);
    video.load();
  });
}

async function seekVideoToTime(video: HTMLVideoElement, timeSec: number): Promise<void> {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return;
  const clamped = Math.min(Math.max(0, timeSec % video.duration), Math.max(0, video.duration - 0.01));
  if (Math.abs(video.currentTime - clamped) < 0.005) return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', finish);
      resolve();
    };
    const timer = window.setTimeout(finish, 180);
    video.addEventListener(
      'seeked',
      () => {
        window.clearTimeout(timer);
        finish();
      },
      { once: true }
    );
    video.currentTime = clamped;
  });
}

/**
 * Mixes the user's AudioBuffer with SceneBeat SFX triggers into a 48kHz stereo AudioBuffer.
 */
async function renderMixedAudioBuffer(
  sourceBuffer: AudioBuffer,
  durationSec: number,
  scenes: SceneBeat[]
): Promise<AudioBuffer> {
  const sampleRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(durationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const srcNode = offline.createBufferSource();
  srcNode.buffer = sourceBuffer;
  srcNode.connect(offline.destination);
  srcNode.start(0);

  for (const beat of scenes) {
    if (beat.sfxTrigger && beat.sfxTrigger !== 'none') {
      scheduleSfxInContext(offline, offline.destination, beat.sfxTrigger, beat.startMs / 1000);
    }
  }

  return offline.startRendering();
}

/**
 * Deterministic frame-by-frame WebCodecs MP4 exporter (1080x1920 H.264 + AAC).
 */
export async function exportVideoToMp4(options: ExportVideoOptions): Promise<Blob> {
  const {
    theme,
    audioBuffer,
    envelope60Hz,
    durationSec,
    fps,
    words,
    scenes,
    faceStickerUrls = [],
    videoUrl = null,
    showSubtitles = true,
    onProgress,
  } = options;

  if (typeof VideoEncoder !== 'function' || typeof AudioEncoder !== 'function') {
    throw new Error('WebCodecs VideoEncoder/AudioEncoder is not supported in this browser.');
  }

  const width = 1080;
  const height = 1920;
  const bitrate = fps === 60 ? 7_000_000 : fps === 30 ? 4_500_000 : 3_500_000;

  onProgress?.(2, 'Preparing 1080x1920 encoders...');

  const videoCodec = await pickSupportedVideoCodec(width, height, fps, bitrate);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate: 48000,
    },
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: videoCodec,
    width,
    height,
    bitrate,
    framerate: fps,
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  audioEncoder.configure({
    codec: 'mp4a.40.2',
    numberOfChannels: 2,
    sampleRate: 48000,
    bitrate: 128_000,
  });

  // Load face stickers & optional user background video
  const faceImages = faceStickerUrls.length > 0 ? await loadFaceImages(faceStickerUrls) : [];
  let userVideoEl: HTMLVideoElement | null = null;
  if (theme.engineType === 'video_overlay' && videoUrl) {
    userVideoEl = await loadVideoElement(videoUrl);
  }

  // Create master 1080x1920 compositing canvas
  const masterCanvas = document.createElement('canvas');
  masterCanvas.width = width;
  masterCanvas.height = height;
  const masterCtx = masterCanvas.getContext('2d');
  if (!masterCtx) {
    throw new Error('Failed to initialize 2D compositing canvas.');
  }

  // Optional 3D offscreen WebGL stage for 3D themes
  let glCanvas: HTMLCanvasElement | null = null;
  let threeStage: ReturnType<typeof createDeterministicThreeStage> | null = null;
  if (theme.engineType === '3d') {
    glCanvas = document.createElement('canvas');
    glCanvas.width = width;
    glCanvas.height = height;
    threeStage = createDeterministicThreeStage(glCanvas, theme);
  }

  const totalFrames = Math.max(1, Math.ceil(durationSec * fps));
  const frameDurationUs = Math.round(1_000_000 / fps);

  try {
    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
      if (encoderError) throw encoderError;

      const t = frameIndex / fps;
      const amplitude = sampleEnvelopeAt(envelope60Hz, t);
      const activeBeat = findBeatAtMs(scenes, t * 1000);

      if (userVideoEl) {
        await seekVideoToTime(userVideoEl, t);
      }

      if (threeStage && glCanvas) {
        threeStage.update(t, amplitude, activeBeat);
        masterCtx.drawImage(glCanvas, 0, 0, width, height);
        drawMotionFrame(masterCtx, {
          width,
          height,
          theme,
          timeSec: t,
          durationSec,
          amplitude,
          words,
          scenes,
          faceStickerImages: faceImages,
          showSubtitles,
          overlayOnly: true,
        });
      } else {
        drawMotionFrame(masterCtx, {
          width,
          height,
          theme,
          timeSec: t,
          durationSec,
          amplitude,
          words,
          scenes,
          faceStickerImages: faceImages,
          videoElement: userVideoEl,
          showSubtitles,
          overlayOnly: false,
        });
      }

      const timestampUs = Math.round((frameIndex * 1_000_000) / fps);
      const frame = new VideoFrame(masterCanvas, {
        timestamp: timestampUs,
        duration: frameDurationUs,
      });

      const keyFrame = frameIndex % (fps * 2) === 0;
      videoEncoder.encode(frame, { keyFrame });
      frame.close();

      // Prevent encoder queue backpressure
      if (videoEncoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 4));
      } else if (frameIndex % 15 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }

      if (frameIndex % 6 === 0 || frameIndex === totalFrames - 1) {
        const pct = Math.min(82, Math.round(5 + ((frameIndex + 1) / totalFrames) * 77));
        onProgress?.(pct, `Rendering video frames (${frameIndex + 1}/${totalFrames})...`);
      }
    }

    onProgress?.(85, 'Mixing voice & sound effects...');
    const mixedAudio = await renderMixedAudioBuffer(audioBuffer, durationSec, scenes);

    // Encode planar f32 stereo AudioData in 1024-sample frames
    const left = mixedAudio.getChannelData(0);
    const right = mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : left;
    const chunkSize = 1024;
    const totalSamples = mixedAudio.length;

    for (let offset = 0; offset < totalSamples; offset += chunkSize) {
      if (encoderError) throw encoderError;
      const frames = Math.min(chunkSize, totalSamples - offset);
      const planar = new Float32Array(frames * 2);
      planar.set(left.subarray(offset, offset + frames), 0);
      planar.set(right.subarray(offset, offset + frames), frames);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: 48000,
        numberOfFrames: frames,
        numberOfChannels: 2,
        timestamp: Math.round((offset / 48000) * 1_000_000),
        data: planar,
      });

      audioEncoder.encode(audioData);
      audioData.close();
    }

    onProgress?.(94, 'Muxing MP4 container...');
    await videoEncoder.flush();
    await audioEncoder.flush();

    if (encoderError) throw encoderError;

    muxer.finalize();
    onProgress?.(100, 'MP4 ready to download!');
    return new Blob([target.buffer], { type: 'video/mp4' });
  } finally {
    threeStage?.dispose();
    if (userVideoEl) {
      userVideoEl.pause();
      userVideoEl.removeAttribute('src');
    }
    if (videoEncoder.state !== 'closed') videoEncoder.close();
    if (audioEncoder.state !== 'closed') audioEncoder.close();
  }
}

