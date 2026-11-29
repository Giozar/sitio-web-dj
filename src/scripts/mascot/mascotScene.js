/**
 * Original DJ mascot for the hero: a rounded robot head with an LED visor
 * (pixel eyes that blink, look at the pointer and turn into an equalizer),
 * headphones with a spinning vinyl on one cup, a boom mic and a speaker-grille
 * mouth. Built from geometry only (no model files), transparent background.
 *
 * createMascotScene(canvas) → { start(), stop(), dispose() }
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = {
  // Site palette (src/styles/variables.css)
  shell: 0x160828, // dark violet shell
  shellDark: 0x07000f, // --color-black-rich
  pink: 0xff00c8, // --color-pink-neon
  blue: 0x00c3ff, // --color-blue-neon
  purple: 0x9b30ff, // --color-purple-mid
  violet: 0x3d0070, // --color-violet
};
const BPM = 124;

function makeVinylTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#07000f';
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  // Grooves
  for (let r = 34; r < 124; r += 3.2) {
    g.strokeStyle = `rgba(155, 48, 255, ${0.12 + (r % 9) * 0.02})`;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  // A bright spiral arm so the spin reads
  g.strokeStyle = 'rgba(255, 0, 200, 0.95)';
  g.lineWidth = 3;
  g.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.05) {
    const r = 30 + a * 6;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.stroke();
  // Label + hole
  g.fillStyle = '#00c3ff';
  g.beginPath();
  g.arc(0, 0, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#07000f';
  g.beginPath();
  g.arc(0, 0, 5, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 0, 200, 0.45)');
  grad.addColorStop(0.4, 'rgba(123, 0, 224, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

const visorVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// LED matrix: blinking pixel eyes that follow uLook, cross-fading (uMix) into
// an equalizer.
const visorFragment = /* glsl */ `
  uniform float uTime;
  uniform float uMix;
  uniform float uBlink;
  uniform vec2 uLook;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    vec2 cells = vec2(30.0, 9.0);
    vec2 uv = vUv;
    vec2 cell = floor(uv * cells);
    vec2 local = fract(uv * cells) - 0.5;
    float led = smoothstep(0.42, 0.28, max(abs(local.x), abs(local.y)));
    vec2 c = cell + 0.5;

    // Eyes: rounded pixel blocks, squashed by the blink
    float h = mix(2.3, 0.35, uBlink);
    vec2 look = uLook * vec2(2.5, 1.2);
    float eyes = 0.0;
    for (int i = 0; i < 2; i++) {
      float cx = (i == 0 ? 9.5 : 20.5) + look.x;
      vec2 d = abs(c - vec2(cx, 4.5 + look.y));
      eyes = max(eyes, step(d.x, 2.6) * step(d.y, h) * (1.0 - step(2.0, d.x) * step(h - 0.6, d.y)));
    }

    // Equalizer columns
    float x = cell.x;
    float bar = (sin(uTime * 7.0 + x * 0.9) * 0.5 + 0.5) * 0.6
              + (sin(uTime * 3.1 - x * 0.37) * 0.5 + 0.5) * 0.4;
    float eq = step(cell.y, bar * cells.y - 0.5);

    float on = mix(eyes, eq, uMix);
    vec3 col = mix(uColorA, uColorB, uv.y * uMix + (1.0 - uMix) * 0.15);
    vec3 glass = vec3(0.004, 0.02, 0.016);
    vec3 outCol = glass + led * (0.05 * uColorB + on * col * 1.6);
    gl_FragColor = vec4(outCol, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createMascotScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.1, 6.6);

  const disposables = [];
  const track = (o) => (disposables.push(o), o);

  // ── Lights ──
  scene.add(new THREE.HemisphereLight(0xe6ccff, 0x030007, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2, 3, 4);
  scene.add(key);
  const rimA = new THREE.PointLight(C.purple, 22, 10);
  rimA.position.set(-2.4, 1.2, -1.6);
  scene.add(rimA);
  const rimB = new THREE.PointLight(C.pink, 14, 10);
  rimB.position.set(2.4, -0.6, -1.4);
  scene.add(rimB);

  // ── Halo behind the head ──
  const glowTex = track(makeGlowTexture());
  const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  halo.scale.setScalar(4.2);
  halo.position.z = -1.2;
  scene.add(halo);

  const root = new THREE.Group();
  scene.add(root);

  // ── Head: rounded shell ──
  const shellMat = track(new THREE.MeshStandardMaterial({ color: C.shell, metalness: 0.35, roughness: 0.32 }));
  const head = new THREE.Mesh(track(new RoundedBoxGeometry(1.5, 1.42, 1.36, 6, 0.48)), shellMat);
  root.add(head);

  // ── LED visor, curved around the front ──
  const visorMat = track(new THREE.ShaderMaterial({
    vertexShader: visorVertex,
    fragmentShader: visorFragment,
    uniforms: {
      uTime: { value: 0 },
      uMix: { value: 0 },
      uBlink: { value: 0 },
      uLook: { value: new THREE.Vector2() },
      uColorA: { value: new THREE.Color(C.pink) },
      uColorB: { value: new THREE.Color(C.blue) },
    },
  }));
  const visorArc = 1.9;
  const visor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.735, 0.735, 0.5, 48, 1, true, -visorArc / 2, visorArc)),
    visorMat,
  );
  visor.position.set(0, 0.12, 0.02);
  root.add(visor);

  // Visor frame lips
  const lipMat = track(new THREE.MeshStandardMaterial({ color: C.shellDark, metalness: 0.6, roughness: 0.25 }));
  [0.37, -0.13].forEach((y) => {
    const lip = new THREE.Mesh(track(new THREE.TorusGeometry(0.74, 0.025, 8, 48, visorArc)), lipMat);
    lip.rotation.set(Math.PI / 2, 0, Math.PI / 2 - visorArc / 2);
    lip.position.y = y;
    root.add(lip);
  });

  // ── Speaker-grille mouth ──
  const grilleMat = track(new THREE.MeshStandardMaterial({
    color: C.shellDark,
    emissive: C.blue,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  }));
  const grilleGeo = track(new RoundedBoxGeometry(0.42, 0.035, 0.04, 2, 0.015));
  const grille = [];
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(grilleGeo, grilleMat);
    // Follow the shell's rounded front (box half-depth 0.68, corner radius 0.48)
    const y = -0.36 - i * 0.075;
    const over = Math.max(0, Math.abs(y) - 0.23);
    slot.position.set(0, y, 0.2 + Math.sqrt(0.48 * 0.48 - over * over) + 0.012);
    root.add(slot);
    grille.push(slot);
  }

  // ── Headphones ──
  const phoneMat = track(new THREE.MeshStandardMaterial({ color: 0x120a1c, metalness: 0.7, roughness: 0.28 }));
  const accentMat = track(new THREE.MeshStandardMaterial({
    color: C.violet,
    emissive: C.pink,
    emissiveIntensity: 0.6,
    metalness: 0.4,
    roughness: 0.3,
  }));
  const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.98, 0.075, 14, 64, Math.PI)), phoneMat);
  band.position.y = 0.02;
  root.add(band);
  const bandStripe = new THREE.Mesh(track(new THREE.TorusGeometry(0.98, 0.02, 8, 64, Math.PI)), accentMat);
  bandStripe.position.set(0, 0.02, 0.07);
  root.add(bandStripe);

  const cupGeo = track(new THREE.CylinderGeometry(0.38, 0.4, 0.24, 48));
  const cushionGeo = track(new THREE.TorusGeometry(0.3, 0.07, 12, 40));
  const ringGeo = track(new THREE.TorusGeometry(0.385, 0.018, 8, 48));
  const vinylTex = track(makeVinylTexture());
  const vinylMat = track(new THREE.MeshStandardMaterial({
    map: vinylTex,
    emissiveMap: vinylTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  }));
  const capMat = track(new THREE.MeshStandardMaterial({ color: C.violet, emissive: C.blue, emissiveIntensity: 0.25, roughness: 0.35 }));
  let vinyl = null;

  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.9, -0.02, 0);
    const shell = new THREE.Mesh(cupGeo, phoneMat);
    shell.rotation.z = Math.PI / 2;
    cup.add(shell);
    const cushion = new THREE.Mesh(cushionGeo, shellMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.x = -side * 0.14;
    cup.add(cushion);
    const ring = new THREE.Mesh(ringGeo, accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = side * 0.125;
    cup.add(ring);
    // Outer face: vinyl on the right cup, plain cap on the left
    const face = new THREE.Mesh(track(new THREE.CircleGeometry(0.34, 48)), side > 0 ? vinylMat : capMat);
    face.rotation.y = side * Math.PI / 2;
    face.position.x = side * 0.122;
    cup.add(face);
    if (side > 0) vinyl = face;
    root.add(cup);
  });

  // ── Boom mic from the left cup to the mouth ──
  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, -0.08, 0.05),
    new THREE.Vector3(-1.0, -0.42, 0.45),
    new THREE.Vector3(-0.62, -0.62, 0.82),
    new THREE.Vector3(-0.28, -0.56, 0.9),
  ]);
  const mic = new THREE.Mesh(track(new THREE.TubeGeometry(micCurve, 40, 0.028, 8, false)), phoneMat);
  root.add(mic);
  const micTipMat = track(new THREE.MeshStandardMaterial({ color: C.violet, emissive: C.pink, emissiveIntensity: 1.2 }));
  const micTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 20, 16)), micTipMat);
  micTip.position.copy(micCurve.getPoint(1));
  root.add(micTip);

  // ── Resize ──
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ── Pointer: the head and the eyes look toward it ──
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector2();
  const onPointer = (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  // ── Loop ──
  const timer = new THREE.Timer();
  let spin = 0;
  let nextBlink = 2;
  let blinkT = -1;

  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    const beat = (t * BPM) / 60;
    const kick = Math.pow(1 - (beat % 1), 3);

    // Turntable spin + nod on the beat + lean toward the pointer
    spin += dt * 0.75;
    look.lerp(pointer, 1 - Math.exp(-dt * 4));
    root.rotation.y = spin;
    root.rotation.x = -look.y * 0.18 + kick * 0.05;
    root.rotation.z = look.x * -0.06;
    root.position.y = Math.sin(t * 1.4) * 0.05 + kick * 0.03;

    // Visor: blink every few seconds; an equalizer for 3 s out of every 9
    if (t > nextBlink && blinkT < 0) blinkT = 0;
    if (blinkT >= 0) {
      blinkT += dt;
      visorMat.uniforms.uBlink.value = Math.sin(Math.min(1, blinkT / 0.16) * Math.PI);
      if (blinkT > 0.16) {
        blinkT = -1;
        visorMat.uniforms.uBlink.value = 0;
        nextBlink = t + 2.5 + Math.random() * 2.5;
      }
    }
    const phase = t % 9;
    const eqTarget = phase > 6 ? 1 : 0;
    visorMat.uniforms.uMix.value += (eqTarget - visorMat.uniforms.uMix.value) * (1 - Math.exp(-dt * 5));
    visorMat.uniforms.uTime.value = t;
    visorMat.uniforms.uLook.value.copy(look);

    if (vinyl) vinyl.rotation.z -= dt * 4.5; // spin around its own face normal
    micTipMat.emissiveIntensity = 0.8 + kick * 0.9;
    grilleMat.emissiveIntensity = 0.25 + kick * 0.5;
    halo.material.opacity = 0.75 + kick * 0.25;

    renderer.render(scene, camera);
  }

  let running = false;
  return {
    start() {
      if (running) return;
      running = true;
      timer.reset?.();
      renderer.setAnimationLoop(frame);
    },
    stop() {
      if (!running) return;
      running = false;
      renderer.setAnimationLoop(null);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      disposables.forEach((d) => d.dispose?.());
      timer.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
