export type SpeakerRole = 'host_1' | 'host_2';
export type CameraAngle = 'wide' | 'close_up_left' | 'close_up_right';
export type CharacterExpression =
  | 'happy'
  | 'excited'
  | 'shocked'
  | 'thinking'
  | 'laughing'
  | 'serious';
export type SfxTrigger = 'none' | 'pop' | 'whoosh' | 'vine_boom';
export type SpokenLanguage = 'id' | 'en' | 'ms';
export type TargetFps = 24 | 30 | 60;

export interface WordTimestamp {
  word: string;
  startMs: number;
  endMs: number;
}

export interface SceneBeat {
  startMs: number;
  endMs: number;
  activeSpeaker: SpeakerRole;
  cameraAngle: CameraAngle;
  expression: CharacterExpression;
  kineticWords: string[];
  sfxTrigger: SfxTrigger;
}

export interface GenerateScenesResponse {
  mode: 'transcribe_only' | 'full_scenes';
  transcript: string;
  words: WordTimestamp[];
  scenes: SceneBeat[];
  audioDurationSec: number;
  remainingSeconds: number;
  sandboxMode: boolean;
}

export interface VoucherStatusInfo {
  code: string;
  packageName: string;
  initialSeconds: number;
  remainingSeconds: number;
  expiresAt: string;
  status: 'ACTIVE' | 'EXPIRED' | 'DEPLETED';
  sandboxMode?: boolean;
}

export interface FaceStickerAsset {
  id: string;
  name: string;
  dataUrl: string;
}

