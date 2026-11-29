import type { SfxTrigger } from './types';

export interface DecodedAudioData {
  audioBuffer: AudioBuffer;
  durationSec: number;
  /** Normalized 0..1 RMS amplitude sampled at 60 steps/sec for fast deterministic animation */
  envelope60Hz: Float32Array;
  wavBlob: Blob;
}

/**
 * Decodes any browser-supported audio or video File/Blob locally in the browser
 * (extracting audio track without uploading video to the server), builds a 60Hz RMS
 * amplitude envelope, and encodes a clean mono/stereo WAV Blob for transcription.
 */
export async function decodeMediaToAudio(file: Blob): Promise<DecodedAudioData> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const durationSec = audioBuffer.duration;
    const envelope60Hz = computeEnvelope60Hz(audioBuffer);
    const wavBlob = audioBufferToWavBlob(audioBuffer);
    return { audioBuffer, durationSec, envelope60Hz, wavBlob };
  } finally {
    await ctx.close();
  }
}

export function computeEnvelope60Hz(audioBuffer: AudioBuffer): Float32Array {
  const steps = Math.max(1, Math.ceil(audioBuffer.duration * 60));
  const envelope = new Float32Array(steps);
  const channel = audioBuffer.getChannelData(0);
  const samplesPerStep = Math.max(1, Math.floor(audioBuffer.sampleRate / 60));

  for (let i = 0; i < steps; i++) {
    const start = i * samplesPerStep;
    const end = Math.min(channel.length, start + samplesPerStep);
    let sumSq = 0;
    const count = Math.max(1, end - start);
    for (let s = start; s < end; s++) {
      const val = channel[s];
      sumSq += val * val;
    }
    const rms = Math.sqrt(sumSq / count);
    // Boost speech RMS smoothly into 0..1
    envelope[i] = Math.min(1, rms * 3.4);
  }
  return envelope;
}

export function sampleEnvelopeAt(envelope: Float32Array, timeSec: number): number {
  if (envelope.length === 0) return 0;
  const idx = Math.min(envelope.length - 1, Math.max(0, Math.floor(timeSec * 60)));
  return envelope[idx];
}

/**
 * Generates a lightweight 16kHz mono WAV Blob to keep transcription uploads fast and zero-storage.
 */
export function audioBufferToWavBlob(audioBuffer: AudioBuffer): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const numChannels = 1;
  const left = audioBuffer.getChannelData(0);
  const right = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;

  // Downsample by simple stride if sampleRate > 24000 to keep upload small
  const stride = sampleRate > 24000 ? 2 : 1;
  const targetRate = Math.round(sampleRate / stride);
  const length = Math.floor(left.length / stride);
  const buffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length * 2, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const srcIdx = i * stride;
    const mono = right ? (left[srcIdx] + right[srcIdx]) * 0.5 : left[srcIdx];
    const clamped = Math.max(-1, Math.min(1, mono));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Generates a deterministic synthesized speech-like sample AudioBuffer (duration ~4.5s)
 * so users can test live 3D/2D previews and full MP4 exports without needing external media files.
 */
export async function createSynthesizedDemoAudio(durationSec = 4.5): Promise<DecodedAudioData> {
  const sampleRate = 44100;
  const frameCount = Math.floor(sampleRate * durationSec);
  const offline = new OfflineAudioContext(1, frameCount, sampleRate);

  const syllables = [
    { start: 0.1, dur: 0.28, freq: 220 },
    { start: 0.45, dur: 0.22, freq: 260 },
    { start: 0.78, dur: 0.32, freq: 295 },
    { start: 1.2, dur: 0.25, freq: 245 },
    { start: 1.55, dur: 0.35, freq: 330 },
    { start: 2.05, dur: 0.24, freq: 270 },
    { start: 2.4, dur: 0.3, freq: 310 },
    { start: 2.85, dur: 0.28, freq: 250 },
    { start: 3.25, dur: 0.36, freq: 345 },
    { start: 3.72, dur: 0.34, freq: 280 },
    { start: 4.12, dur: 0.26, freq: 240 },
  ];

  for (const syl of syllables) {
    if (syl.start >= durationSec) break;
    const osc = offline.createOscillator();
    const filter = offline.createBiquadFilter();
    const gain = offline.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(syl.freq, syl.start);
    osc.frequency.exponentialRampToValueAtTime(syl.freq * 1.12, syl.start + syl.dur * 0.6);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, syl.start);
    filter.Q.setValueAtTime(2.2, syl.start);

    gain.gain.setValueAtTime(0.001, syl.start);
    gain.gain.exponentialRampToValueAtTime(0.32, syl.start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, syl.start + syl.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(offline.destination);

    osc.start(syl.start);
    osc.stop(syl.start + syl.dur + 0.02);
  }

  const audioBuffer = await offline.startRendering();
  const envelope60Hz = computeEnvelope60Hz(audioBuffer);
  const wavBlob = audioBufferToWavBlob(audioBuffer);
  return { audioBuffer, durationSec: audioBuffer.duration, envelope60Hz, wavBlob };
}

/**
 * Synthesizes crisp sound effects (pop, whoosh, vine_boom) directly into an AudioBuffer
 * or OfflineAudioContext for deterministic mixing in MP4 exports and live previews.
 */
export function scheduleSfxInContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  sfx: SfxTrigger,
  whenSec: number
): void {
  if (sfx === 'none' || whenSec < 0) return;

  if (sfx === 'pop') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, whenSec);
    osc.frequency.exponentialRampToValueAtTime(140, whenSec + 0.09);
    gain.gain.setValueAtTime(0.28, whenSec);
    gain.gain.exponentialRampToValueAtTime(0.001, whenSec + 0.1);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(whenSec);
    osc.stop(whenSec + 0.11);
  } else if (sfx === 'whoosh') {
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, whenSec);
    filter.frequency.exponentialRampToValueAtTime(2200, whenSec + 0.14);
    filter.frequency.exponentialRampToValueAtTime(450, whenSec + 0.24);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, whenSec);
    gain.gain.linearRampToValueAtTime(0.24, whenSec + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, whenSec + 0.24);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    noise.start(whenSec);
    noise.stop(whenSec + 0.25);
  } else if (sfx === 'vine_boom') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, whenSec);
    osc.frequency.exponentialRampToValueAtTime(38, whenSec + 0.42);
    gain.gain.setValueAtTime(0.45, whenSec);
    gain.gain.exponentialRampToValueAtTime(0.001, whenSec + 0.48);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(whenSec);
    osc.stop(whenSec + 0.5);
  }
}

/**
 * Simple client-side background removal fallback for face sticker photos:
 * converts uploaded portrait into a clean circular/soft-cutout PNG sticker with subtle rim glow.
 */
export async function processFaceStickerImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 360;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;

  // Draw square crop into temp canvas to sample corner background color
  const temp = document.createElement('canvas');
  temp.width = size;
  temp.height = size;
  const tctx = temp.getContext('2d');
  if (tctx) {
    tctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
    const imgData = tctx.getImageData(0, 0, size, size);
    const d = imgData.data;
    // Sample top-left & top-right corners to detect solid studio backdrop
    const bgR = (d[0] + d[(size - 1) * 4]) / 2;
    const bgG = (d[1] + d[(size - 1) * 4 + 1]) / 2;
    const bgB = (d[2] + d[(size - 1) * 4 + 2]) / 2;

    for (let i = 0; i < d.length; i += 4) {
      const dr = d[i] - bgR;
      const dg = d[i + 1] - bgG;
      const db = d[i + 2] - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < 38) {
        d[i + 3] = 0;
      } else if (dist < 58) {
        d[i + 3] = Math.round(((dist - 38) / 20) * 255);
      }
    }
    tctx.putImageData(imgData, 0, 0);
  }

  // Apply clean rounded sticker mask + crisp white/blue sticker border
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(temp, 0, 0);
  ctx.restore();

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  bitmap.close();
  return canvas.toDataURL('image/png');
}

