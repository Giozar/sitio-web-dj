/**
 * Procedural 3D DJ mixer + scroll-driven atmosphere (smoke, light particles,
 * dance-floor beams, LED wall, shockwave rings).
 *
 * The scene knows nothing about scroll: the controller feeds it a continuous
 * service position `s` (0 → 6, one unit per service) via setProgress(), and the
 * scene derives the mixer pose, effect levels and palette from it.
 *
 * Conventions (see .agents/skills/threejs-*):
 * - renderer.setAnimationLoop, pixel ratio capped, everything disposed in dispose().
 * - Glowing parts use unlit / additive materials so bloom picks them up.
 * - Mobile: no bloom, fewer particles, lower pixel ratio.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Brand palette (mirrors src/styles/variables.css)
const C = {
  black: 0x030007,
  purple: 0x7b00e0,
  purpleMid: 0x9b30ff,
  magenta: 0xc400b0,
  pink: 0xff00c8,
  pinkSoft: 0xff6bd6,
  blue: 0x00c3ff,
  blueElectric: 0x004fff,
  candle: 0xffb347,
  candleSoft: 0xffd580,
};

// One row per service (same order as strings.services.items).
// Columns: smoke, particles, beams, screen, warm, rings, ledWall
const LEVELS = [
  [1.0, 0.15, 0.0, 0.35, 0.0, 1.0, 0.0], // Sonido profesional y DJ  → humo + ondas
  [0.45, 0.35, 0.0, 0.25, 1.0, 0.15, 0.0], // Iluminación ambiental   → luz cálida
  [0.2, 1.0, 1.0, 0.55, 0.0, 0.5, 0.15], // Iluminación de pista    → partículas de luz + haces
  [0.1, 0.3, 0.15, 1.0, 0.0, 0.2, 1.0], // Pantallas LED y video   → pantalla + muro LED
  [1.0, 0.65, 0.3, 0.4, 0.15, 0.3, 0.0], // Efectos especiales      → niebla densa
  [0.4, 0.5, 0.3, 0.5, 0.6, 0.3, 0.4], // Diseño de ambiente      → paleta cambiante
  [0.6, 0.9, 0.9, 1.0, 0.3, 0.85, 0.7], // Producción técnica      → todo encendido
];
const ENERGY = [0.85, 0.35, 1.0, 0.7, 0.8, 0.6, 1.0];
const PALETTE = [
  [C.purple, C.pink],
  [C.candle, C.pinkSoft],
  [C.pink, C.blue],
  [C.blue, C.purpleMid],
  [C.purpleMid, C.blue],
  [C.magenta, C.candle],
  [C.pink, C.blue],
];
// Tilt toward the camera at each resting pose (radians)
const TILT = [0.5, 0.32, 0.62, 0.22, 0.45, 0.38, 0.55];

const BPM = 124;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function createMixerScene(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !mobile,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  // Neutral keeps the neon saturated (ACES washed bright colours to white)
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.setClearColor(C.black, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.black);
  scene.fog = new THREE.FogExp2(C.black, 0.04);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.2;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 2.6, 9.5);
  camera.lookAt(0, 0, 0);

  // Keep track of everything we allocate so dispose() can free it.
  const disposables = [];
  const track = (...items) => {
    disposables.push(...items);
    return items[0];
  };

  // ── Lights ────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0x8a6cff, 0x030007, 0.25);
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(2, 6, 5);
  const rimA = new THREE.PointLight(C.purple, 30, 14, 1.6);
  rimA.position.set(-4, 2.5, -2.5);
  const rimB = new THREE.PointLight(C.pink, 30, 14, 1.6);
  rimB.position.set(4, 2.5, -2.5);
  const warm = new THREE.PointLight(C.candle, 0, 12, 1.4);
  warm.position.set(0, 3.2, 3);
  scene.add(hemi, key, rimA, rimB, warm);

  // ── Hierarchy: root (layout) → floater (bob) → mixer (spin + tilt) ──
  const root = new THREE.Group();
  const floater = new THREE.Group();
  const mixer = new THREE.Group();
  root.add(floater);
  floater.add(mixer);
  scene.add(root);

  // ── Materials ─────────────────────────────────────────────
  const matBody = track(new THREE.MeshStandardMaterial({ color: 0x120a1c, metalness: 0.65, roughness: 0.38 }));
  const matPlate = track(new THREE.MeshStandardMaterial({ color: 0x1b1226, metalness: 0.35, roughness: 0.55 }));
  const matMetal = track(new THREE.MeshStandardMaterial({ color: 0xb9b3c9, metalness: 1, roughness: 0.28 }));
  const matVinyl = track(new THREE.MeshStandardMaterial({ color: 0x07040b, metalness: 0.2, roughness: 0.22 }));
  const matRubber = track(new THREE.MeshStandardMaterial({ color: 0x0b0710, metalness: 0, roughness: 0.85 }));
  const matSlot = track(new THREE.MeshStandardMaterial({ color: 0x020104, metalness: 0, roughness: 1 }));
  const matCap = track(new THREE.MeshStandardMaterial({ color: 0xe9e4f5, metalness: 0.1, roughness: 0.4 }));
  const matMarker = track(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const matRingA = track(new THREE.MeshBasicMaterial({ color: C.pink, toneMapped: false }));
  const matRingB = track(new THREE.MeshBasicMaterial({ color: C.blue, toneMapped: false }));

  // ── Mixer body ────────────────────────────────────────────
  const body = new THREE.Mesh(track(new RoundedBoxGeometry(4.6, 0.34, 2.8, 4, 0.12)), matBody);
  const plate = new THREE.Mesh(track(new RoundedBoxGeometry(4.4, 0.04, 2.6, 2, 0.08)), matPlate);
  plate.position.y = 0.18;
  mixer.add(body, plate);
  const TOP = 0.2; // top surface height

  // Jog wheels
  const jogs = [];
  const geoJogBase = track(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 64));
  const geoPlatter = track(new THREE.CylinderGeometry(0.68, 0.7, 0.08, 64));
  const geoVinyl = track(new THREE.CylinderGeometry(0.56, 0.56, 0.02, 64));
  const geoCap = track(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24));
  const geoMarker = track(new THREE.BoxGeometry(0.03, 0.015, 0.2));
  const geoLedRing = track(new THREE.TorusGeometry(0.74, 0.014, 8, 128));
  [-1.45, 1.45].forEach((x, i) => {
    const base = new THREE.Mesh(geoJogBase, matRubber);
    base.position.set(x, TOP + 0.02, -0.15);
    const ledRing = new THREE.Mesh(geoLedRing, i === 0 ? matRingA : matRingB);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.set(x, TOP + 0.05, -0.15);
    const spin = new THREE.Group();
    spin.position.set(x, TOP + 0.08, -0.15);
    const platter = new THREE.Mesh(geoPlatter, matMetal);
    const vinyl = new THREE.Mesh(geoVinyl, matVinyl);
    vinyl.position.y = 0.05;
    const cap = new THREE.Mesh(geoCap, matMetal);
    cap.position.y = 0.07;
    const marker = new THREE.Mesh(geoMarker, matMarker);
    marker.position.set(0, 0.065, -0.42);
    spin.add(platter, vinyl, cap, marker);
    mixer.add(base, ledRing, spin);
    jogs.push(spin);
  });

  // Performance pads: 2 decks × 4 × 2 (one instanced draw call)
  const padGeo = track(new RoundedBoxGeometry(0.24, 0.06, 0.2, 2, 0.03));
  const padMat = track(new THREE.MeshBasicMaterial({ toneMapped: false }));
  const pads = new THREE.InstancedMesh(padGeo, padMat, 16);
  const tmp = new THREE.Object3D();
  let p = 0;
  [-1.45, 1.45].forEach((deckX) => {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        tmp.position.set(deckX - 0.45 + col * 0.3, TOP + 0.03, 0.88 + row * 0.26);
        tmp.updateMatrix();
        pads.setMatrixAt(p++, tmp.matrix);
      }
    }
  });
  pads.instanceMatrix.needsUpdate = true;
  mixer.add(pads);

  // Knobs (2 channels × 3 rows)
  const knobs = [];
  const geoKnob = track(new THREE.CylinderGeometry(0.075, 0.085, 0.09, 24));
  const geoKnobTick = track(new THREE.BoxGeometry(0.012, 0.012, 0.06));
  [-0.32, 0.32].forEach((x) => {
    [-0.42, -0.12, 0.18].forEach((z) => {
      const knob = new THREE.Group();
      knob.position.set(x, TOP + 0.045, z);
      const k = new THREE.Mesh(geoKnob, matRubber);
      const tick = new THREE.Mesh(geoKnobTick, matMarker);
      tick.position.set(0, 0.05, -0.04);
      knob.add(k, tick);
      mixer.add(knob);
      knobs.push(knob);
    });
  });

  // Channel faders
  const faders = [];
  const geoSlot = track(new THREE.BoxGeometry(0.04, 0.01, 0.5));
  const geoFaderCap = track(new RoundedBoxGeometry(0.14, 0.07, 0.08, 2, 0.02));
  [-0.32, 0.32].forEach((x) => {
    const slot = new THREE.Mesh(geoSlot, matSlot);
    slot.position.set(x, TOP + 0.005, 0.7);
    const cap = new THREE.Mesh(geoFaderCap, matCap);
    cap.position.set(x, TOP + 0.04, 0.7);
    mixer.add(slot, cap);
    faders.push(cap);
  });

  // Crossfader
  const xSlot = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.01, 0.04)), matSlot);
  xSlot.position.set(0, TOP + 0.005, 1.12);
  const xCap = new THREE.Mesh(track(new RoundedBoxGeometry(0.08, 0.07, 0.15, 2, 0.02)), matCap);
  xCap.position.set(0, TOP + 0.04, 1.12);
  mixer.add(xSlot, xCap);

  // VU meters: 2 columns × 10 segments (one instanced draw call)
  const VU_SEGS = 10;
  const vuGeo = track(new THREE.BoxGeometry(0.07, 0.02, 0.06));
  const vuMat = track(new THREE.MeshBasicMaterial({ toneMapped: false }));
  const vu = new THREE.InstancedMesh(vuGeo, vuMat, VU_SEGS * 2);
  for (let c = 0; c < 2; c++) {
    for (let k = 0; k < VU_SEGS; k++) {
      tmp.position.set(c === 0 ? -0.08 : 0.08, TOP + 0.01, 0.5 - k * 0.095);
      tmp.updateMatrix();
      vu.setMatrixAt(c * VU_SEGS + k, tmp.matrix);
    }
  }
  vu.instanceMatrix.needsUpdate = true;
  mixer.add(vu);

  // Screen with an animated EQ shader
  const screenMat = track(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLevel: { value: 0.3 },
      uColorA: { value: new THREE.Color(C.purple) },
      uColorB: { value: new THREE.Color(C.pink) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLevel;
      uniform vec3 uColorA, uColorB;
      varying vec2 vUv;
      void main() {
        float bars = 18.0;
        float i = floor(vUv.x * bars);
        float fx = fract(vUv.x * bars);
        float h = 0.12 + 0.8 * uLevel * abs(sin(uTime * (1.6 + mod(i, 5.0) * 0.55) + i * 1.7));
        float on = step(vUv.y, h) * step(0.18, fx) * step(fx, 0.82) * step(0.35, fract(vUv.y * 14.0));
        vec3 col = mix(uColorA, uColorB, vUv.y) * on * (0.5 + uLevel * 0.7);
        col += vec3(0.02, 0.0, 0.04);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    toneMapped: false,
  }));
  const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, 0.42)), screenMat);
  screen.rotation.x = -Math.PI / 2 + 0.35;
  screen.position.set(0, TOP + 0.12, -0.98);
  const screenFrame = new THREE.Mesh(track(new RoundedBoxGeometry(1.05, 0.52, 0.05, 2, 0.02)), matRubber);
  screenFrame.rotation.x = 0.35 - Math.PI / 2;
  screenFrame.position.set(0, TOP + 0.1, -1.0);
  mixer.add(screenFrame, screen);

  // ── Floor glow under the mixer ────────────────────────────
  const glowTex = track(makeRadialTexture());
  const floorGlowMat = track(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: C.purple,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const floorGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(9, 9)), floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -0.9;
  root.add(floorGlow);

  // ── Shockwave rings ───────────────────────────────────────
  const ringGeo = track(new THREE.RingGeometry(0.97, 1, 128));
  const rings = [0, 1, 2].map(() => {
    const m = track(new THREE.MeshBasicMaterial({
      color: C.pink,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }));
    const r = new THREE.Mesh(ringGeo, m);
    r.rotation.x = -Math.PI / 2;
    r.position.y = -0.4;
    root.add(r);
    return r;
  });

  // ── Smoke (sprites with a procedural soft texture) ────────
  const smokeTex = track(makeSmokeTexture());
  const smokeCount = mobile ? 14 : 30;
  const smoke = [];
  for (let i = 0; i < smokeCount; i++) {
    const m = track(new THREE.SpriteMaterial({
      map: smokeTex,
      color: C.purpleMid,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }));
    const sp = new THREE.Sprite(m);
    const size = 4 + Math.random() * 5;
    sp.scale.set(size, size * 0.7, 1);
    sp.position.set((Math.random() - 0.5) * 16, -1.6 + Math.random() * 2.2, -3.5 + Math.random() * 4.5);
    sp.userData = {
      base: sp.position.clone(),
      speed: 0.08 + Math.random() * 0.18,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.1,
      alpha: 0.07 + Math.random() * 0.1,
    };
    scene.add(sp);
    smoke.push(sp);
  }

  // ── Light particles (GPU-animated points) ─────────────────
  const particleCount = mobile ? 500 : 1400;
  const pGeo = track(new THREE.BufferGeometry());
  const pPos = new Float32Array(particleCount * 3);
  const pSeed = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 18;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    pSeed[i] = Math.random();
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  const pMat = track(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uSize: { value: mobile ? 46 : 60 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uColorA: { value: new THREE.Color(C.pink) },
      uColorB: { value: new THREE.Color(C.blue) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uLevel, uSize, uPixelRatio;
      attribute float aSeed;
      varying float vSeed;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.2 + aSeed * 0.55) + 4.5, 9.0) - 4.5;
        p.x += sin(uTime * 0.6 + aSeed * 30.0) * 0.35;
        p.z += cos(uTime * 0.5 + aSeed * 20.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.55 + 0.45 * sin(uTime * 3.0 + aSeed * 50.0);
        gl_PointSize = uSize * uPixelRatio * (0.35 + aSeed) * twinkle / -mv.z;
        vSeed = aSeed;
        vAlpha = uLevel * twinkle * smoothstep(4.5, 3.0, abs(p.y));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA, uColorB;
      varying float vSeed;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        vec3 col = mix(uColorA, uColorB, step(0.5, vSeed));
        gl_FragColor = vec4(col * 1.1, a * vAlpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // ── Dance-floor beams (additive cones) ────────────────────
  const BEAM_H = 9;
  const beamGeo = track(new THREE.ConeGeometry(1.1, BEAM_H, 40, 1, true));
  beamGeo.translate(0, -BEAM_H / 2, 0); // apex at the origin, opening downward
  const beamMats = [];
  const beams = [-4.2, -2.1, 0, 2.1, 4.2].map((x, i) => {
    const m = track(new THREE.ShaderMaterial({
      uniforms: {
        uLevel: { value: 0 },
        uColor: { value: new THREE.Color(i % 2 ? C.blue : C.pink) },
      },
      vertexShader: /* glsl */ `
        varying float vH;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vH = clamp(-position.y / ${BEAM_H.toFixed(1)}, 0.0, 1.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uLevel;
        uniform vec3 uColor;
        varying float vH;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float facing = pow(abs(dot(vN, vV)), 2.0);
          float a = pow(1.0 - vH, 1.6) * facing * uLevel * 0.35;
          gl_FragColor = vec4(uColor, a);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    beamMats.push(m);
    const beam = new THREE.Mesh(beamGeo, m);
    beam.position.set(x, 5.2, -2.6);
    beam.userData.phase = i * 1.3;
    scene.add(beam);
    return beam;
  });

  // ── LED wall (grid of square points behind everything) ────
  const cols = mobile ? 36 : 64;
  const rowsN = mobile ? 18 : 26;
  const lGeo = track(new THREE.BufferGeometry());
  const lPos = new Float32Array(cols * rowsN * 3);
  let li = 0;
  for (let y = 0; y < rowsN; y++) {
    for (let x = 0; x < cols; x++) {
      lPos[li++] = (x / (cols - 1) - 0.5) * 24;
      lPos[li++] = (y / (rowsN - 1) - 0.5) * 10 + 1.2;
      lPos[li++] = -8;
    }
  }
  lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
  const lMat = track(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uSize: { value: mobile ? 90 : 120 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uColorA: { value: new THREE.Color(C.blue) },
      uColorB: { value: new THREE.Color(C.purpleMid) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uSize, uPixelRatio;
      varying float vB;
      varying float vX;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPixelRatio / -mv.z;
        float w = sin(position.x * 0.45 + uTime * 2.2) * cos(position.y * 0.6 - uTime * 1.4);
        vB = step(0.15, w) * (0.4 + 0.6 * w);
        vX = position.x / 24.0 + 0.5;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLevel;
      uniform vec3 uColorA, uColorB;
      varying float vB;
      varying float vX;
      void main() {
        vec2 q = abs(gl_PointCoord - 0.5);
        float sq = step(max(q.x, q.y), 0.36);
        vec3 col = mix(uColorA, uColorB, vX);
        float a = sq * uLevel * (0.08 + vB);
        gl_FragColor = vec4(col, a * 0.8);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  const ledWall = new THREE.Points(lGeo, lMat);
  scene.add(ledWall);

  // ── Post-processing (desktop only) ────────────────────────
  let composer = null;
  let bloom = null;
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.4, 0.55);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // ── State ─────────────────────────────────────────────────
  const state = {
    target: 0, // service position from the controller (0 → 6)
    current: 0,
    intro: 0, // 0 → 1 as the section enters
    introTarget: 0,
    velocity: 0,
    pulse: 0,
  };
  const levels = new Float32Array(7);
  const colA = new THREE.Color();
  const colB = new THREE.Color();
  const tmpCol = new THREE.Color();
  const padColor = new THREE.Color();
  const timer = new THREE.Timer();
  let running = false;
  let time = 0;

  function sampleService(s) {
    const i = Math.min(5, Math.floor(s));
    const f = clamp01(s - i);
    for (let k = 0; k < 7; k++) levels[k] = LEVELS[i][k] + (LEVELS[i + 1][k] - LEVELS[i][k]) * f;
    colA.setHex(PALETTE[i][0]).lerp(tmpCol.setHex(PALETTE[i + 1][0]), f);
    colB.setHex(PALETTE[i][1]).lerp(tmpCol.setHex(PALETTE[i + 1][1]), f);
    // "Diseño de ambiente": the palette cycles while that service is in focus
    const design = clamp01(1 - Math.abs(s - 5));
    if (design > 0) {
      colA.offsetHSL(Math.sin(time * 0.5) * 0.12 * design, 0, 0);
      colB.offsetHSL(Math.cos(time * 0.4) * 0.12 * design, 0, 0);
    }
    return {
      energy: ENERGY[i] + (ENERGY[i + 1] - ENERGY[i]) * f,
      tilt: TILT[i] + (TILT[i + 1] - TILT[i]) * f,
    };
  }

  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 1 / 20);
    time += dt;

    // Ease toward the scrubbed target (extra polish on top of GSAP scrub)
    const prev = state.current;
    state.current += (state.target - state.current) * (1 - Math.exp(-dt * 7));
    state.intro += (state.introTarget - state.intro) * (1 - Math.exp(-dt * 3));
    state.velocity += ((state.current - prev) / Math.max(dt, 1e-3) - state.velocity) * 0.2;
    state.pulse = Math.max(0, state.pulse - dt * 1.6);

    const s = state.current;
    const { energy, tilt } = sampleService(s);
    const [lvSmoke, lvParticles, lvBeams, lvScreen, lvWarm, lvRings, lvLed] = levels;
    const intro = state.intro;
    const beatPhase = (time * BPM) / 60;
    const beat = Math.floor(beatPhase);
    const beatFrac = beatPhase - beat;
    const kick = Math.pow(1 - beatFrac, 4) * energy;

    // Mixer pose: one full turn per service + resting tilt toward the camera
    mixer.rotation.y = s * Math.PI * 2 - 0.35;
    mixer.rotation.x = tilt;
    floater.position.y = Math.sin(time * 1.1) * 0.06 - (1 - intro) * 1.4;
    floater.rotation.z = Math.sin(time * 0.7) * 0.02;
    const introScale = 0.85 + intro * 0.15 + state.pulse * 0.03;
    floater.scale.setScalar(introScale);

    // Jog wheels: idle spin + scroll velocity scratch
    const jogSpeed = 1.6 + state.velocity * 18;
    jogs[0].rotation.y += dt * jogSpeed;
    jogs[1].rotation.y -= dt * jogSpeed * 0.92;

    // Knobs, faders, crossfader react to the service position
    knobs.forEach((k, i) => { k.rotation.y = -s * 0.9 - i * 0.7 + Math.sin(time + i) * 0.05; });
    faders[0].position.z = 0.7 + Math.sin(s * 1.7) * 0.18;
    faders[1].position.z = 0.7 + Math.cos(s * 1.3) * 0.18;
    xCap.position.x = Math.sin(s * Math.PI) * 0.24;

    // Pads light on the beat
    for (let i = 0; i < 16; i++) {
      const on = ((beat + i * 3) % 8 < 2 ? 1 : 0.12) * (0.3 + 0.7 * energy) + state.pulse * 0.6;
      padColor.copy(i % 2 ? colB : colA).multiplyScalar(Math.min(1, on));
      pads.setColorAt(i, padColor);
    }
    pads.instanceColor.needsUpdate = true;

    // VU meters
    for (let c = 0; c < 2; c++) {
      const lvl = clamp01((0.25 + kick * 0.6 + Math.abs(Math.sin(time * (3.1 + c))) * 0.25) * (0.4 + energy * 0.7));
      for (let k = 0; k < VU_SEGS; k++) {
        const t = k / (VU_SEGS - 1);
        const lit = t <= lvl ? 1 : 0.06;
        padColor.setHex(t > 0.8 ? C.pink : t > 0.5 ? C.purpleMid : C.blue).multiplyScalar(lit * 0.9);
        vu.setColorAt(c * VU_SEGS + k, padColor);
      }
    }
    vu.instanceColor.needsUpdate = true;

    // Screen
    screenMat.uniforms.uTime.value = time;
    screenMat.uniforms.uLevel.value = Math.min(1, lvScreen + kick * 0.25);
    screenMat.uniforms.uColorA.value.copy(colA);
    screenMat.uniforms.uColorB.value.copy(colB);

    // LED rings around the jog wheels
    matRingA.color.copy(colA).multiplyScalar(0.5 + kick * 0.4);
    matRingB.color.copy(colB).multiplyScalar(0.5 + kick * 0.4);

    // Lights
    rimA.color.copy(colA);
    rimB.color.copy(colB);
    rimA.intensity = 14 + kick * 8 + state.pulse * 14;
    rimB.intensity = 14 + kick * 8 + state.pulse * 14;
    warm.intensity = lvWarm * 28;
    hemi.intensity = 0.22 + lvWarm * 0.15;

    // Floor glow
    floorGlowMat.color.copy(colA).lerp(tmpCol.setHex(C.candle), lvWarm * 0.6);
    floorGlowMat.opacity = (0.2 + kick * 0.12 + state.pulse * 0.2) * intro;

    // Shockwave rings on the beat
    rings.forEach((r, i) => {
      const ph = (beatPhase * 0.5 + i / 3) % 1;
      r.scale.setScalar(1.5 + ph * 5.5);
      r.material.opacity = (1 - ph) * (lvRings * 0.45 + state.pulse * 0.3) * intro;
      r.material.color.copy(i % 2 ? colB : colA);
    });

    // Smoke drifts and swirls
    smoke.forEach((sp) => {
      const u = sp.userData;
      sp.position.x = u.base.x + Math.sin(time * u.speed + u.phase) * 1.6;
      sp.position.y = u.base.y + Math.sin(time * u.speed * 0.7 + u.phase) * 0.3;
      sp.material.rotation += u.spin * dt;
      sp.material.opacity = u.alpha * lvSmoke * (0.6 + intro * 0.4);
      // Tinted, never whitened: a white tint turned the smoke into a milky veil
      sp.material.color.copy(colA).multiplyScalar(0.7);
    });

    // Particles
    pMat.uniforms.uTime.value = time;
    pMat.uniforms.uLevel.value = lvParticles * intro;
    pMat.uniforms.uColorA.value.copy(colA);
    pMat.uniforms.uColorB.value.copy(colB);

    // Beams sweep
    beams.forEach((b, i) => {
      b.rotation.z = Math.sin(time * 0.9 + b.userData.phase) * 0.55;
      b.rotation.x = 0.25 + Math.cos(time * 0.6 + b.userData.phase) * 0.15;
      beamMats[i].uniforms.uLevel.value = lvBeams * (0.75 + kick * 0.5) * intro;
      beamMats[i].uniforms.uColor.value.copy(i % 2 ? colB : colA);
    });

    // LED wall
    lMat.uniforms.uTime.value = time;
    lMat.uniforms.uLevel.value = lvLed * intro;
    lMat.uniforms.uColorA.value.copy(colB);
    lMat.uniforms.uColorB.value.copy(colA);

    if (composer) {
      bloom.strength = 0.45 + kick * 0.1 + state.pulse * 0.2;
      composer.render(dt);
    } else {
      renderer.render(scene, camera);
    }
  }

  // ── Layout / resize ───────────────────────────────────────
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    const pr = renderer.getPixelRatio();
    pMat.uniforms.uPixelRatio.value = pr;
    lMat.uniforms.uPixelRatio.value = pr;

    if (camera.aspect >= 1) {
      // Desktop: mixer on the right, copy on the left
      root.position.set(Math.min(2.3, 0.95 * camera.aspect), -0.15, 0);
      root.scale.setScalar(1);
      camera.fov = 32;
    } else {
      // Portrait: mixer in the upper half, copy below
      root.position.set(0, 1.35, 0);
      root.scale.setScalar(Math.min(0.78, Math.max(0.5, camera.aspect * 1.05)));
      camera.fov = 40;
    }
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    /** s: continuous service position (0 → 6). */
    setProgress(s) {
      state.target = s;
    },
    /** 0 → 1 as the section scrolls into view. */
    setIntro(v) {
      state.introTarget = v;
    },
    /** Flash on service change / sound hit. */
    pulse() {
      state.pulse = 1;
    },
    start() {
      if (running) return;
      running = true;
      timer.reset();
      renderer.setAnimationLoop(frame);
    },
    stop() {
      running = false;
      renderer.setAnimationLoop(null);
    },
    dispose() {
      this.stop();
      ro.disconnect();
      scene.traverse((obj) => {
        if (obj.isMesh || obj.isPoints || obj.isSprite) obj.dispose?.();
      });
      disposables.forEach((d) => d.dispose?.());
      composer?.dispose();
      envRT.dispose();
      pmrem.dispose();
      timer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

function makeSmokeTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const x = size / 2 + (Math.random() - 0.5) * size * 0.4;
    const y = size / 2 + (Math.random() - 0.5) * size * 0.35;
    const r = size * (0.16 + Math.random() * 0.26);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Fade edges so sprites never show a hard border
  g.globalCompositeOperation = 'destination-in';
  const mask = g.createRadialGradient(size / 2, size / 2, size * 0.15, size / 2, size / 2, size / 2);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = mask;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRadialTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.15)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
