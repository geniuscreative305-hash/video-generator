'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat, WordTimestamp } from '@/lib/types';

interface ThreeSceneRendererProps {
  theme: ThemeConfig;
  timeSec: number;
  durationSec: number;
  amplitude: number;
  words: WordTimestamp[];
  scenes: SceneBeat[];
  className?: string;
}

function findBeat(scenes: SceneBeat[], timeMs: number): SceneBeat | null {
  for (const s of scenes) {
    if (timeMs >= s.startMs && timeMs <= s.endMs) return s;
  }
  return scenes[0] ?? null;
}

interface StageRigProps {
  theme: ThemeConfig;
  timeSec: number;
  amplitude: number;
  beat: SceneBeat | null;
}

function StageRig({ theme, timeSec, amplitude, beat }: StageRigProps) {
  const host1HeadRef = useRef<THREE.Group>(null);
  const host1MouthRef = useRef<THREE.Mesh>(null);
  const host2HeadRef = useRef<THREE.Group>(null);
  const cityGroupRef = useRef<THREE.Group>(null);
  const targetLook = useMemo(() => new THREE.Vector3(0, 1.3, -0.2), []);
  const targetCam = useMemo(() => new THREE.Vector3(0, 1.95, 5.8), []);

  const isDuo = theme.slug === 'roblox_bot' || theme.slug === 'brick_duo';
  const isBrick = theme.slug === 'brick_talk' || theme.slug === 'brick_duo';
  const isCity = theme.slug === 'toy_city' || theme.slug === 'upgrade_city';

  const speaker = beat?.activeSpeaker ?? 'host_1';
  const angle = beat?.cameraAngle ?? 'wide';

  useFrame((state) => {
    const h1Active = !isDuo || speaker === 'host_1';
    const h2Active = isDuo && speaker === 'host_2';

    if (host1HeadRef.current) {
      const bounce = h1Active ? amplitude * 0.16 : Math.sin(timeSec * 2.2) * 0.02;
      host1HeadRef.current.position.y = 1.28 + bounce;
      host1HeadRef.current.rotation.z = h1Active ? Math.sin(timeSec * 12) * amplitude * 0.12 : 0;
      host1HeadRef.current.rotation.x = h1Active ? -amplitude * 0.1 : 0;
    }

    if (host1MouthRef.current) {
      host1MouthRef.current.scale.y = h1Active ? 1 + amplitude * 2.6 : 1;
    }

    if (host2HeadRef.current && isDuo) {
      const bounce = h2Active ? amplitude * 0.18 : Math.sin(timeSec * 2.5 + 1) * 0.02;
      host2HeadRef.current.position.y = 1.08 + bounce;
      host2HeadRef.current.rotation.z = h2Active ? Math.sin(timeSec * 14) * amplitude * 0.14 : 0;
    }

    if (cityGroupRef.current && isCity) {
      cityGroupRef.current.children.forEach((child, idx) => {
        child.scale.y = 1 + amplitude * (0.2 + (idx % 3) * 0.1);
      });
    }

    if (angle === 'close_up_left') {
      targetCam.set(isDuo ? -1.0 : 0, 2.05, 3.65);
      targetLook.set(isDuo ? -1.0 : 0, 1.85, -0.2);
    } else if (angle === 'close_up_right' && isDuo) {
      targetCam.set(1.0, 1.95, 3.65);
      targetLook.set(1.0, 1.7, -0.15);
    } else {
      targetCam.set(Math.sin(timeSec * 0.8) * 0.16, 1.95, 5.8);
      targetLook.set(0, 1.35, -0.2);
    }

    state.camera.position.lerp(targetCam, 0.18);
    state.camera.lookAt(targetLook);
  });

  const h1TorsoColor = isBrick ? '#EF4444' : '#2563EB';
  const h1HeadColor = isBrick ? '#FACC15' : '#FDE68A';

  return (
    <>
      <color attach="background" args={['#0B0E14']} />
      <fogExp2 attach="fog" args={['#0B0E14', 0.045]} />

      <ambientLight intensity={0.85} color="#DBEAFE" />
      <directionalLight position={[3, 6, 5]} intensity={1.7} color="#FFFFFF" />
      <pointLight position={[-2.8, 3.2, -1.8]} intensity={8} distance={14} color="#3B82F6" />
      <pointLight position={[2.8, 2.5, -1.5]} intensity={6} distance={12} color="#60A5FA" />

      {/* Floor & Studio Backdrop */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[14, 0.2, 10]} />
        <meshStandardMaterial color="#111622" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.2, -2.8]}>
        <boxGeometry args={[9, 7, 0.2]} />
        <meshStandardMaterial color="#131B2B" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.1, -2.6]} scale={[1 + amplitude * 0.12, 1, 1]}>
        <boxGeometry args={[5.2, 0.12, 0.12]} />
        <meshStandardMaterial color="#3B82F6" emissive="#1D63FF" emissiveIntensity={2} />
      </mesh>

      {/* Studio Desk (hidden on city flyover themes) */}
      {!isCity && (
        <group>
          <RoundedBox args={[4.4, 0.18, 1.45]} radius={0.04} position={[0, 0.78, 0.35]}>
            <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0.72, 0.35]}>
            <boxGeometry args={[4.44, 0.06, 1.48]} />
            <meshStandardMaterial color="#3B82F6" emissive="#1D63FF" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0, 0.36, 0.35]}>
            <boxGeometry args={[3.8, 0.72, 1.1]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
          <mesh position={[isDuo ? -0.82 : 0, 1.05, 0.42]}>
            <boxGeometry args={[0.12, 0.38, 0.12]} />
            <meshStandardMaterial color="#64748B" metalness={0.5} />
          </mesh>
          {isDuo && (
            <mesh position={[0.82, 1.05, 0.42]}>
              <boxGeometry args={[0.12, 0.38, 0.12]} />
              <meshStandardMaterial color="#64748B" metalness={0.5} />
            </mesh>
          )}
        </group>
      )}

      {/* Host 1: Blocky Toy / Brick Avatar */}
      <group position={[isDuo ? -1.05 : 0, 0.85, -0.2]}>
        <RoundedBox args={[0.95, 1.0, 0.58]} radius={0.06} position={[0, 0.48, 0]}>
          <meshStandardMaterial color={h1TorsoColor} roughness={0.35} />
        </RoundedBox>
        <group ref={host1HeadRef} position={[0, 1.28, 0]}>
          <RoundedBox args={[0.76, 0.72, 0.72]} radius={0.08}>
            <meshStandardMaterial color={h1HeadColor} roughness={0.3} />
          </RoundedBox>
          {isBrick ? (
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.12, 16]} />
              <meshStandardMaterial color={h1HeadColor} roughness={0.3} />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[0.86, 0.12, 0.18]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
              <mesh position={[-0.43, 0.04, 0]}>
                <boxGeometry args={[0.1, 0.34, 0.3]} />
                <meshStandardMaterial color="#3B82F6" emissive="#1D63FF" emissiveIntensity={0.8} />
              </mesh>
              <mesh position={[0.43, 0.04, 0]}>
                <boxGeometry args={[0.1, 0.34, 0.3]} />
                <meshStandardMaterial color="#3B82F6" emissive="#1D63FF" emissiveIntensity={0.8} />
              </mesh>
            </group>
          )}
          <mesh position={[-0.16, 0.08, 0.36]}>
            <boxGeometry args={[0.1, 0.12, 0.05]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0.16, 0.08, 0.36]}>
            <boxGeometry args={[0.1, 0.12, 0.05]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh ref={host1MouthRef} position={[0, -0.14, 0.36]}>
            <boxGeometry args={[0.24, 0.08, 0.05]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      </group>

      {/* Host 2: Mini Robot (roblox_bot) or Second Brick (brick_duo) */}
      {isDuo && (
        <group position={[1.05, 0.85, -0.15]}>
          <RoundedBox args={[0.76, 0.72, 0.56]} radius={0.06} position={[0, 0.38, 0]}>
            <meshStandardMaterial color={isBrick ? '#3B82F6' : '#334155'} roughness={0.35} />
          </RoundedBox>
          <group ref={host2HeadRef} position={[0, 1.08, 0]}>
            <RoundedBox args={[0.74, 0.62, 0.64]} radius={0.08}>
              <meshStandardMaterial color={isBrick ? '#FACC15' : '#475569'} roughness={0.3} />
            </RoundedBox>
            <mesh position={[0, 0.04, 0.32]}>
              <boxGeometry args={[0.58, 0.24, 0.06]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            <mesh position={[-0.14, 0.05, 0.35]}>
              <boxGeometry args={[0.12, 0.1, 0.04]} />
              <meshStandardMaterial color="#60A5FA" emissive="#3B82F6" emissiveIntensity={2} />
            </mesh>
            <mesh position={[0.14, 0.05, 0.35]}>
              <boxGeometry args={[0.12, 0.1, 0.04]} />
              <meshStandardMaterial color="#60A5FA" emissive="#3B82F6" emissiveIntensity={2} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <boxGeometry args={[0.06, 0.26, 0.06]} />
              <meshStandardMaterial color="#94A3B8" />
            </mesh>
            <mesh position={[0, 0.58, 0]}>
              <boxGeometry args={[0.14, 0.14, 0.14]} />
              <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={2.4} />
            </mesh>
          </group>
        </group>
      )}

      {/* City Towers for toy_city / upgrade_city */}
      {isCity && (
        <group ref={cityGroupRef}>
          {[-3, -2, -1, 1, 2, 3].map((i) => {
            const h = 1.6 + ((Math.abs(i) * 7) % 3) * 0.7;
            return (
              <mesh
                key={i}
                position={[i * 0.85, h / 2, -1.4 - (Math.abs(i) % 2) * 0.6]}
              >
                <boxGeometry args={[0.65, h, 0.65]} />
                <meshStandardMaterial
                  color={theme.slug === 'upgrade_city' ? '#1E1B4B' : '#1E293B'}
                  emissive={theme.slug === 'upgrade_city' ? '#3B82F6' : '#0EA5E9'}
                  emissiveIntensity={0.55}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </>
  );
}

export function ThreeSceneRenderer({
  theme,
  timeSec,
  durationSec,
  amplitude,
  words,
  scenes,
  className = '',
}: ThreeSceneRendererProps) {
  const timeMs = timeSec * 1000;
  const activeBeat = findBeat(scenes, timeMs);
  const progressPct = durationSec > 0 ? Math.min(100, (timeSec / durationSec) * 100) : 0;

  const activeWordGroup = useMemo(() => {
    if (words.length > 0) {
      let activeIdx = words.findIndex((w) => timeMs >= w.startMs && timeMs <= w.endMs);
      if (activeIdx === -1) {
        activeIdx = words.findIndex((w) => w.startMs > timeMs);
        if (activeIdx === -1) activeIdx = words.length - 1;
        else if (activeIdx > 0) activeIdx -= 1;
      }
      const start = Math.floor(activeIdx / 4) * 4;
      return words.slice(start, start + 4);
    }
    if (activeBeat?.kineticWords?.length) {
      return activeBeat.kineticWords.map((word) => ({
        word,
        startMs: activeBeat.startMs,
        endMs: activeBeat.endMs,
      }));
    }
    return [];
  }, [words, timeMs, activeBeat]);

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#0B0E14] ${className}`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.95, 5.8], fov: 42 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <StageRig theme={theme} timeSec={timeSec} amplitude={amplitude} beat={activeBeat} />
      </Canvas>

      {/* Top progress bar */}
      <div className="pointer-events-none absolute inset-x-4 top-3 h-1 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full bg-blue-500 transition-[width] duration-75"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Live Speaker & Camera Cut HUD */}
      {activeBeat && (
        <div className="pointer-events-none absolute left-3 top-6 flex items-center gap-1.5 rounded-full border border-white/10 bg-[#161C28]/80 px-2.5 py-1 text-[10px] font-medium text-blue-300 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
          <span>{activeBeat.activeSpeaker === 'host_2' ? 'Bot' : 'Host'}</span>
          <span className="text-slate-500">·</span>
          <span className="uppercase">{activeBeat.cameraAngle.replace(/_/g, ' ')}</span>
        </div>
      )}

      {/* Word-Highlighted Subtitles */}
      {activeWordGroup.length > 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-12 flex flex-wrap items-center justify-center gap-1.5">
          {activeWordGroup.map((w, idx) => {
            const isActive = timeMs >= w.startMs && timeMs <= w.endMs;
            return (
              <span
                key={`${w.word}-${idx}`}
                className={`rounded-xl border px-2.5 py-1 text-sm font-extrabold tracking-tight transition-all duration-100 ${
                  isActive
                    ? 'scale-105 border-blue-400 bg-[#1D63FF] text-white shadow-[0_0_20px_rgba(29,99,255,0.5)]'
                    : 'border-white/10 bg-slate-900/85 text-slate-200'
                }`}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

