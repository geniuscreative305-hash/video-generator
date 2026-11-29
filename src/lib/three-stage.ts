import * as THREE from 'three';
import type { ThemeConfig } from '@/themes/registry';
import type { SceneBeat } from './types';

export interface DeterministicThreeStage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (timeSec: number, amplitude: number, beat: SceneBeat | null) => void;
  dispose: () => void;
}

function makeRoundedBox(
  w: number,
  h: number,
  d: number,
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.15,
    emissive,
    emissiveIntensity,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds a deterministic Three.js stage at 1080x1920 for WebCodecs frame-by-frame export.
 */
export function createDeterministicThreeStage(
  canvas: HTMLCanvasElement,
  theme: ThemeConfig
): DeterministicThreeStage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false,
  });
  renderer.setSize(1080, 1920, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e14);
  scene.fog = new THREE.FogExp2(0x0b0e14, 0.045);

  const camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 100);
  camera.position.set(0, 1.85, 6.2);
  camera.lookAt(0, 1.15, 0);

  // Studio Lighting
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
  keyLight.position.set(3, 6, 5);
  scene.add(keyLight);

  const rimBlue = new THREE.PointLight(0x3b82f6, 6, 14);
  rimBlue.position.set(-2.8, 3.2, -1.8);
  scene.add(rimBlue);

  const rimCyan = new THREE.PointLight(0x60a5fa, 4, 12);
  rimCyan.position.set(2.8, 2.5, -1.5);
  scene.add(rimCyan);

  // Studio Floor & Backdrop Glow Ring
  const floor = makeRoundedBox(14, 0.2, 10, 0x111622);
  floor.position.set(0, -0.1, 0);
  scene.add(floor);

  const backPanel = makeRoundedBox(9, 7, 0.2, 0x131b2b);
  backPanel.position.set(0, 3.2, -2.8);
  scene.add(backPanel);

  const neonBar = makeRoundedBox(5.2, 0.12, 0.12, 0x3b82f6, 0x1d63ff, 2.2);
  neonBar.position.set(0, 4.1, -2.6);
  scene.add(neonBar);

  // Studio Podcast Desk
  const deskGroup = new THREE.Group();
  const deskTop = makeRoundedBox(4.4, 0.18, 1.45, 0x1e293b);
  deskTop.position.set(0, 0.78, 0.35);
  const deskTrim = makeRoundedBox(4.44, 0.06, 1.48, 0x3b82f6, 0x1d63ff, 1.5);
  deskTrim.position.set(0, 0.72, 0.35);
  const deskBase = makeRoundedBox(3.8, 0.72, 1.1, 0x0f172a);
  deskBase.position.set(0, 0.36, 0.35);
  deskGroup.add(deskTop, deskTrim, deskBase);
  scene.add(deskGroup);

  const isDuo = theme.slug === 'roblox_bot' || theme.slug === 'brick_duo';
  const isBrick = theme.slug === 'brick_talk' || theme.slug === 'brick_duo';
  const isCity = theme.slug === 'toy_city' || theme.slug === 'upgrade_city';

  // Host 1 (Blocky Avatar or Brick Character)
  const host1Group = new THREE.Group();
  host1Group.position.set(isDuo ? -1.05 : 0, 0.85, -0.2);

  const h1TorsoColor = isBrick ? 0xef4444 : 0x2563eb;
  const h1HeadColor = isBrick ? 0xfacc15 : 0xfde68a;

  const h1Torso = makeRoundedBox(0.95, 1.0, 0.58, h1TorsoColor);
  h1Torso.position.set(0, 0.48, 0);
  const h1HeadGroup = new THREE.Group();
  h1HeadGroup.position.set(0, 1.28, 0);

  const h1Head = makeRoundedBox(0.76, 0.72, 0.72, h1HeadColor);
  h1HeadGroup.add(h1Head);

  if (isBrick) {
    const stud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: h1HeadColor, roughness: 0.3 })
    );
    stud.position.set(0, 0.42, 0);
    h1HeadGroup.add(stud);
  } else {
    // Headphones on Toy Avatar
    const hpBand = makeRoundedBox(0.86, 0.12, 0.18, 0x1e293b);
    hpBand.position.set(0, 0.4, 0);
    const hpL = makeRoundedBox(0.1, 0.34, 0.3, 0x3b82f6, 0x1d63ff, 0.8);
    hpL.position.set(-0.43, 0.04, 0);
    const hpR = makeRoundedBox(0.1, 0.34, 0.3, 0x3b82f6, 0x1d63ff, 0.8);
    hpR.position.set(0.43, 0.04, 0);
    h1HeadGroup.add(hpBand, hpL, hpR);
  }

  // Eyes & Mouth
  const h1EyeL = makeRoundedBox(0.1, 0.12, 0.05, 0x0f172a);
  h1EyeL.position.set(-0.16, 0.08, 0.36);
  const h1EyeR = makeRoundedBox(0.1, 0.12, 0.05, 0x0f172a);
  h1EyeR.position.set(0.16, 0.08, 0.36);
  const h1Mouth = makeRoundedBox(0.24, 0.08, 0.05, 0x0f172a);
  h1Mouth.position.set(0, -0.14, 0.36);
  h1HeadGroup.add(h1EyeL, h1EyeR, h1Mouth);

  host1Group.add(h1Torso, h1HeadGroup);
  scene.add(host1Group);

  // Host 2 (Mini Robot or Second Brick Character for duo themes)
  const host2Group = new THREE.Group();
  host2Group.position.set(1.05, 0.85, -0.15);
  host2Group.visible = isDuo;

  const h2Body = makeRoundedBox(0.76, 0.72, 0.56, isBrick ? 0x3b82f6 : 0x334155);
  h2Body.position.set(0, 0.38, 0);
  const h2HeadGroup = new THREE.Group();
  h2HeadGroup.position.set(0, 1.08, 0);

  const h2Head = makeRoundedBox(0.74, 0.62, 0.64, isBrick ? 0xfacc15 : 0x475569);
  const h2Visor = makeRoundedBox(0.58, 0.24, 0.06, 0x0f172a);
  h2Visor.position.set(0, 0.04, 0.32);
  const h2EyeL = makeRoundedBox(0.12, 0.1, 0.04, 0x60a5fa, 0x3b82f6, 2.0);
  h2EyeL.position.set(-0.14, 0.05, 0.35);
  const h2EyeR = makeRoundedBox(0.12, 0.1, 0.04, 0x60a5fa, 0x3b82f6, 2.0);
  h2EyeR.position.set(0.14, 0.05, 0.35);
  const h2Antenna = makeRoundedBox(0.06, 0.26, 0.06, 0x94a3b8);
  h2Antenna.position.set(0, 0.42, 0);
  const h2Orb = makeRoundedBox(0.14, 0.14, 0.14, 0x38bdf8, 0x38bdf8, 2.5);
  h2Orb.position.set(0, 0.58, 0);

  h2HeadGroup.add(h2Head, h2Visor, h2EyeL, h2EyeR, h2Antenna, h2Orb);
  host2Group.add(h2Body, h2HeadGroup);
  scene.add(host2Group);

  // Desk Microphones
  const mic1 = makeRoundedBox(0.12, 0.38, 0.12, 0x64748b);
  mic1.position.set(isDuo ? -0.82 : 0, 1.05, 0.42);
  scene.add(mic1);
  if (isDuo) {
    const mic2 = makeRoundedBox(0.12, 0.38, 0.12, 0x64748b);
    mic2.position.set(0.82, 1.05, 0.42);
    scene.add(mic2);
  }

  // City Skyline Towers (for toy_city & upgrade_city)
  const cityTowers: THREE.Mesh[] = [];
  if (isCity) {
    deskGroup.visible = false;
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const h = 1.6 + ((Math.abs(i) * 7) % 3) * 0.7;
      const tower = makeRoundedBox(
        0.65,
        h,
        0.65,
        theme.slug === 'upgrade_city' ? 0x1e1b4b : 0x1e293b,
        theme.slug === 'upgrade_city' ? 0x3b82f6 : 0x0ea5e9,
        0.55
      );
      tower.position.set(i * 0.85, h / 2, -1.4 - (Math.abs(i) % 2) * 0.6);
      scene.add(tower);
      cityTowers.push(tower);
    }
  }

  const update = (timeSec: number, amplitude: number, beat: SceneBeat | null) => {
    const speaker = beat?.activeSpeaker ?? 'host_1';
    const angle = beat?.cameraAngle ?? 'wide';

    // Head bobbing driven by audio amplitude at deterministic time t
    const h1Active = !isDuo || speaker === 'host_1';
    const h2Active = isDuo && speaker === 'host_2';

    const h1Bounce = h1Active ? amplitude * 0.16 : Math.sin(timeSec * 2.2) * 0.02;
    const h2Bounce = h2Active ? amplitude * 0.18 : Math.sin(timeSec * 2.5 + 1) * 0.02;

    h1HeadGroup.position.y = 1.28 + h1Bounce;
    h1HeadGroup.rotation.z = h1Active ? Math.sin(timeSec * 12) * amplitude * 0.12 : 0;
    h1HeadGroup.rotation.x = h1Active ? -amplitude * 0.1 : 0;
    h1Mouth.scale.y = h1Active ? 1 + amplitude * 2.6 : 1;

    if (isDuo) {
      h2HeadGroup.position.y = 1.08 + h2Bounce;
      h2HeadGroup.rotation.z = h2Active ? Math.sin(timeSec * 14) * amplitude * 0.14 : 0;
      h2EyeL.scale.y = h2Active ? 1 + amplitude * 1.4 : 1;
      h2EyeR.scale.y = h2Active ? 1 + amplitude * 1.4 : 1;
    }

    // Pulsing city towers
    cityTowers.forEach((tower, idx) => {
      const scaleY = 1 + amplitude * (0.22 + (idx % 3) * 0.1);
      tower.scale.y = scaleY;
    });

    // Camera cuts per SceneGraph
    if (angle === 'close_up_left') {
      camera.position.set(isDuo ? -1.0 : 0, 2.05, 3.65);
      camera.lookAt(isDuo ? -1.0 : 0, 1.85, -0.2);
    } else if (angle === 'close_up_right' && isDuo) {
      camera.position.set(1.0, 1.95, 3.65);
      camera.lookAt(1.0, 1.7, -0.15);
    } else {
      const drift = Math.sin(timeSec * 0.8) * 0.18;
      camera.position.set(drift, 1.95, 5.8);
      camera.lookAt(0, 1.35, -0.2);
    }

    neonBar.scale.x = 1 + amplitude * 0.12;
    renderer.render(scene, camera);
  };

  const dispose = () => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    renderer.dispose();
  };

  return { renderer, scene, camera, update, dispose };
}

