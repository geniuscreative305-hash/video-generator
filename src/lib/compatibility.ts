import type { TargetFps } from './types';

export interface CompatibilityReport {
  isSupported: boolean;
  hasVideoEncoder: boolean;
  hasAudioEncoder: boolean;
  hasWebGL2: boolean;
  isInAppBrowser: boolean;
  inAppBrowserName: string | null;
  gpuRenderer: string;
  benchmarkMs: number;
  recommendedFps: TargetFps;
  issues: string[];
}

function detectInAppBrowser(ua: string): string | null {
  if (/BytedanceWebview|TikTok/i.test(ua)) return 'TikTok';
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
  if (/Line\//i.test(ua)) return 'LINE';
  if (/WhatsApp/i.test(ua)) return 'WhatsApp';
  return null;
}

/**
 * Verifies WebCodecs (VideoEncoder, AudioEncoder) and WebGL2 support,
 * plus executes a fast GPU render micro-benchmark (< 25ms) to recommend FPS.
 */
export function checkBrowserCompatibility(): CompatibilityReport {
  if (typeof window === 'undefined') {
    return {
      isSupported: true,
      hasVideoEncoder: true,
      hasAudioEncoder: true,
      hasWebGL2: true,
      isInAppBrowser: false,
      inAppBrowserName: null,
      gpuRenderer: 'SSR',
      benchmarkMs: 0,
      recommendedFps: 30,
      issues: [],
    };
  }

  const ua = navigator.userAgent || '';
  const inAppBrowserName = detectInAppBrowser(ua);
  const isInAppBrowser = inAppBrowserName !== null;

  const hasVideoEncoder = typeof window.VideoEncoder === 'function';
  const hasAudioEncoder = typeof window.AudioEncoder === 'function';

  let hasWebGL2 = false;
  let gpuRenderer = 'Unknown GPU';
  let benchmarkMs = 999;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const gl = canvas.getContext('webgl2', {
      powerPreference: 'high-performance',
      antialias: false,
    });

    if (gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
      hasWebGL2 = true;

      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugExt) {
        const rawRenderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
        if (typeof rawRenderer === 'string' && rawRenderer.trim()) {
          gpuRenderer = rawRenderer;
        }
      }

      // Lightweight GPU clear + scissor fill benchmark across 12 passes
      const t0 = performance.now();
      for (let i = 0; i < 12; i++) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor((i * 17) % 128, (i * 19) % 128, 128, 128);
        gl.clearColor((i % 5) / 5, 0.25, 0.85, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.finish();
      benchmarkMs = Math.round((performance.now() - t0) * 100) / 100;
    }
  } catch {
    hasWebGL2 = false;
  }

  const issues: string[] = [];
  if (isInAppBrowser) {
    issues.push(
      `In-app browser detected (${inAppBrowserName}). Open this page in Chrome, Edge, or Safari.`
    );
  }
  if (!hasVideoEncoder) {
    issues.push('WebCodecs VideoEncoder is unavailable in this browser.');
  }
  if (!hasAudioEncoder) {
    issues.push('WebCodecs AudioEncoder is unavailable in this browser.');
  }
  if (!hasWebGL2) {
    issues.push('WebGL2 hardware acceleration is unavailable.');
  }

  let recommendedFps: TargetFps = 30;
  if (benchmarkMs <= 8) {
    recommendedFps = 60;
  } else if (benchmarkMs > 25) {
    recommendedFps = 24;
  }

  return {
    isSupported: hasVideoEncoder && hasAudioEncoder && hasWebGL2 && !isInAppBrowser,
    hasVideoEncoder,
    hasAudioEncoder,
    hasWebGL2,
    isInAppBrowser,
    inAppBrowserName,
    gpuRenderer,
    benchmarkMs,
    recommendedFps,
    issues,
  };
}

