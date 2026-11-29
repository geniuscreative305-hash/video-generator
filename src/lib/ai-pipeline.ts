import Groq from 'groq-sdk';
import { GoogleGenAI, Type } from '@google/genai';
import { cleanEnv } from '@/lib/env';
import type { ThemeConfig } from '@/themes/registry';
import type {
  CameraAngle,
  CharacterExpression,
  SceneBeat,
  SfxTrigger,
  SpokenLanguage,
  WordTimestamp,
} from './types';

export function isGroqConfigured(): boolean {
  const key = cleanEnv(process.env.GROQ_API_KEY);
  return Boolean(key && !key.includes('your_groq_api_key'));
}

export function isGeminiConfigured(): boolean {
  const key = cleanEnv(process.env.GEMINI_API_KEY);
  return Boolean(key && !key.includes('your_gemini_api_key'));
}

/**
 * Aligns a manual transcript evenly across the audio duration as fallback or when
 * the user pastes custom lyrics/script in sandbox mode.
 */
export function buildWordTimestampsFromText(
  text: string,
  durationSec: number
): WordTimestamp[] {
  const cleanWords = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleanWords.length === 0) return [];

  const totalMs = Math.max(1000, Math.round(durationSec * 1000));
  const stepMs = totalMs / cleanWords.length;

  return cleanWords.map((word, idx) => ({
    word,
    startMs: Math.round(idx * stepMs),
    endMs: Math.round((idx + 1) * stepMs),
  }));
}

/**
 * Synthesizes deterministic SceneGraph[] locally when Gemini key is absent (Sandbox Mode)
 * or when aligning manual text.
 */
export function buildDeterministicScenes(
  words: WordTimestamp[],
  theme: ThemeConfig,
  durationSec: number
): SceneBeat[] {
  const totalMs = Math.max(1000, Math.round(durationSec * 1000));
  const isDuo = theme.slug === 'roblox_bot' || theme.slug === 'brick_duo';
  const angles: CameraAngle[] = isDuo
    ? ['wide', 'close_up_left', 'close_up_right', 'wide']
    : ['wide', 'close_up_left'];
  const expressions: CharacterExpression[] = [
    'excited',
    'happy',
    'thinking',
    'shocked',
    'laughing',
  ];

  if (words.length === 0) {
    const chunkMs = Math.max(1200, Math.round(totalMs / 3));
    const beats: SceneBeat[] = [];
    for (let i = 0; i < 3; i++) {
      const startMs = i * chunkMs;
      const endMs = i === 2 ? totalMs : Math.min(totalMs, (i + 1) * chunkMs);
      beats.push({
        startMs,
        endMs,
        activeSpeaker: isDuo && i % 2 === 1 ? 'host_2' : 'host_1',
        cameraAngle: angles[i % angles.length],
        expression: expressions[i % expressions.length],
        kineticWords: [theme.name.toUpperCase()],
        sfxTrigger: i === 0 ? 'whoosh' : i === 2 ? 'pop' : 'none',
      });
    }
    return beats;
  }

  // Group every 3-4 words into a directed SceneBeat
  const beats: SceneBeat[] = [];
  const groupSize = 4;
  for (let i = 0; i < words.length; i += groupSize) {
    const slice = words.slice(i, i + groupSize);
    const beatIdx = Math.floor(i / groupSize);
    const startMs = slice[0].startMs;
    const endMs =
      i + groupSize >= words.length ? totalMs : slice[slice.length - 1].endMs;

    const sfx: SfxTrigger =
      beatIdx === 0
        ? 'whoosh'
        : beatIdx % 3 === 2
          ? (theme.defaultSfx.includes('vine_boom') ? 'vine_boom' : 'pop')
          : beatIdx % 2 === 1
            ? 'pop'
            : 'none';

    beats.push({
      startMs,
      endMs: Math.max(startMs + 250, endMs),
      activeSpeaker: isDuo && beatIdx % 2 === 1 ? 'host_2' : 'host_1',
      cameraAngle: angles[beatIdx % angles.length],
      expression: expressions[beatIdx % expressions.length],
      kineticWords: slice.slice(0, 3).map((w) => w.word),
      sfxTrigger: sfx,
    });
  }

  return beats;
}

interface GroqVerboseWord {
  word: string;
  start: number;
  end: number;
}

export async function transcribeInMemoryWithGroq(params: {
  audioFile: File;
  language: SpokenLanguage;
  manualTranscript?: string;
  durationSec: number;
  fallbackSampleText: string;
}): Promise<{ transcript: string; words: WordTimestamp[]; sandboxMode: boolean }> {
  const { audioFile, language, manualTranscript, durationSec, fallbackSampleText } = params;

  if (!isGroqConfigured()) {
    const text = manualTranscript?.trim() || fallbackSampleText;
    return {
      transcript: text,
      words: buildWordTimestampsFromText(text, durationSec),
      sandboxMode: true,
    };
  }

  const groq = new Groq({ apiKey: cleanEnv(process.env.GROQ_API_KEY) });
  const result = await groq.audio.transcriptions.create({
    file: audioFile,
    model: 'whisper-large-v3',
    response_format: 'verbose_json',
    timestamp_granularities: ['word'],
    language,
    prompt: manualTranscript?.trim() || undefined,
  });

  const raw = result as unknown as {
    text?: string;
    words?: GroqVerboseWord[];
  };

  const transcript = manualTranscript?.trim() || raw.text?.trim() || '';
  const groqWords = Array.isArray(raw.words) ? raw.words : [];

  let words: WordTimestamp[] = groqWords.map((w) => ({
    word: String(w.word ?? '').trim(),
    startMs: Math.max(0, Math.round((w.start ?? 0) * 1000)),
    endMs: Math.max(100, Math.round((w.end ?? 0.2) * 1000)),
  })).filter((w) => w.word.length > 0);

  if (words.length === 0 && transcript) {
    words = buildWordTimestampsFromText(transcript, durationSec);
  }

  return { transcript, words, sandboxMode: false };
}

export async function generateScenesWithGemini(params: {
  theme: ThemeConfig;
  words: WordTimestamp[];
  transcript: string;
  durationSec: number;
}): Promise<{ scenes: SceneBeat[]; sandboxMode: boolean }> {
  const { theme, words, transcript, durationSec } = params;

  if (!isGeminiConfigured()) {
    return {
      scenes: buildDeterministicScenes(words, theme, durationSec),
      sandboxMode: true,
    };
  }

  const ai = new GoogleGenAI({ apiKey: cleanEnv(process.env.GEMINI_API_KEY) });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: JSON.stringify({
      themeSlug: theme.slug,
      themeName: theme.name,
      durationMs: Math.round(durationSec * 1000),
      transcript,
      words,
    }),
    config: {
      systemInstruction: `${theme.geminiSystemPrompt}\nOutput a cohesive SceneGraph covering 0 to durationMs without overlapping beats.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                startMs: { type: Type.INTEGER },
                endMs: { type: Type.INTEGER },
                activeSpeaker: {
                  type: Type.STRING,
                  enum: ['host_1', 'host_2'],
                },
                cameraAngle: {
                  type: Type.STRING,
                  enum: ['wide', 'close_up_left', 'close_up_right'],
                },
                expression: {
                  type: Type.STRING,
                  enum: ['happy', 'excited', 'shocked', 'thinking', 'laughing', 'serious'],
                },
                kineticWords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                sfxTrigger: {
                  type: Type.STRING,
                  enum: ['none', 'pop', 'whoosh', 'vine_boom'],
                },
              },
              required: [
                'startMs',
                'endMs',
                'activeSpeaker',
                'cameraAngle',
                'expression',
                'kineticWords',
                'sfxTrigger',
              ],
            },
          },
        },
        required: ['scenes'],
      },
    },
  });

  const text = response.text ?? '{}';
  const parsed = JSON.parse(text) as { scenes?: SceneBeat[] };
  const scenes = Array.isArray(parsed.scenes) && parsed.scenes.length > 0
    ? parsed.scenes
    : buildDeterministicScenes(words, theme, durationSec);

  return { scenes, sandboxMode: false };
}

