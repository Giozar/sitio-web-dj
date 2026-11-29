/**
 * Scroll controller for the #servicios mixer experience.
 *
 * - One scrubbed GSAP timeline on the section drives a proxy value p (0 → 7).
 *   p is remapped so each service gets a resting plateau and the mixer makes
 *   one full turn between services (s = 0 → 6, see toServicePosition).
 * - Three.js is lazy-loaded when the section approaches, so it never competes
 *   with the intro's hero images.
 * - The render loop only runs while the section is on screen.
 * - Returns a cleanup function (called from gsap.matchMedia revert and on
 *   astro:before-swap via homeAnimations.js).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createMixerAudio } from './mixerAudio.js';

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp01 = gsap.utils.clamp(0, 1);

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** p (0 → count) → s (0 → count-1) with a plateau on every service. */
function toServicePosition(p, count) {
  const last = count - 1;
  const q = Math.min(last, Math.max(0, p - 0.5));
  if (q >= last) return last;
  const i = Math.floor(q);
  const f = q - i;
  // Rest for the first/last 30% of each segment, turn in the middle 40%
  return i + smoother(clamp01((f - 0.3) / 0.4));
}

export function initMixerExperience({ mobile = false } = {}) {
  const section = document.getElementById('servicios');
  if (!section || !hasWebGL()) return () => {};

  const canvas = section.querySelector('.mixer__canvas');
  const panels = Array.from(section.querySelectorAll('.mixer__panel'));
  const ticks = Array.from(section.querySelectorAll('.mixer__tick'));
  const soundBtn = section.querySelector('.mixer__sound');
  const soundLabel = section.querySelector('.mixer__sound-label');
  // Chrome that emerges after the intro's shockwaves (panels are handled apart)
  const chrome = [
    section.querySelector('.mixer__header'),
    section.querySelector('.mixer__controls'),
    section.querySelector('.mixer__ticks'),
  ].filter(Boolean);
  const count = panels.length;
  if (!canvas || !count) return () => {};

  section.classList.add('is-enhanced');

  const audio = createMixerAudio();
  let scene = null;
  let disposed = false;
  let servicePos = 0;
  let active = -1;
  let soundTimer = 0;
  let entry = 0; // 0 → 1: UI fades in once the mixer has risen
  let landed = false;

  gsap.set(canvas, { autoAlpha: 0 });

  // Panels fade with opacity only (not autoAlpha) so screen readers can still
  // read every service; they hold no interactive content, so no ghost clicks.
  function renderPanels(s) {
    panels.forEach((panel, j) => {
      const d = s - j;
      gsap.set(panel, { opacity: clamp01(1 - Math.abs(d) * 2.4) * entry, y: -d * 48 + (1 - entry) * 24 });
    });
  }

  function setActive(i) {
    if (i === active) return;
    const first = active === -1;
    active = i;
    ticks.forEach((t, j) => {
      if (j === i) t.setAttribute('aria-current', 'step');
      else t.removeAttribute('aria-current');
    });
    panels.forEach((panel, j) => panel.classList.toggle('is-active', j === i));
    if (first) return;
    scene?.pulse();
    if (audio.enabled) {
      // Debounce so a fast scroll through several services plays only the last
      clearTimeout(soundTimer);
      soundTimer = window.setTimeout(() => audio.play(active), 90);
    }
  }

  function update(p) {
    servicePos = toServicePosition(p, count);
    scene?.setProgress(servicePos);
    renderPanels(servicePos);
    setActive(Math.round(servicePos));
  }

  // ── Main scrubbed timeline (ScrollTrigger on the timeline) ──
  const proxy = { p: 0 };
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
    },
  });
  tl.to(proxy, { p: count, ease: 'none', duration: 1, onUpdate: () => update(proxy.p) });

  // The copy arrives after the intro's waves have cleared the hall
  function setEntry(progress) {
    entry = smoother(clamp01((progress - 0.25) / 0.4));
    gsap.set(chrome, { opacity: entry, y: (1 - entry) * 24 });
    renderPanels(servicePos);
    // The intro's CSS shockwaves hand off to the mixer's 3D ones: one burst
    // when it lands (re-arms after scrolling back up)
    if (progress >= 0.55 && !landed) {
      landed = true;
      scene?.pulse();
    } else if (progress < 0.15) {
      landed = false;
    }
  }

  // ── Mixer rises out of the smoke as the section enters ──
  const introST = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'top top',
    onUpdate: (self) => {
      scene?.setIntro(self.progress);
      setEntry(self.progress);
    },
    onLeave: () => {
      scene?.setIntro(1);
      setEntry(1);
    },
  });

  // ── Render loop only while on screen ──
  const visibilityST = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      if (!scene) return;
      if (self.isActive) scene.start();
      else scene.stop();
    },
  });

  // ── Lazy-load Three.js one viewport before the section ──
  async function loadScene() {
    try {
      const { createMixerScene } = await import('./mixerScene.js');
      if (disposed) return;
      scene = createMixerScene(canvas, { mobile });
    } catch (err) {
      // WebGL failed: fall back to the static list layout
      console.warn('[mixer] 3D scene unavailable, using static layout', err);
      section.classList.remove('is-enhanced');
      gsap.set([...panels, ...chrome], { clearProps: 'opacity,transform' });
      ScrollTrigger.refresh();
      return;
    }
    // Read the triggers' live state: the page may have loaded mid-section
    scene.setProgress(servicePos);
    scene.setIntro(introST.progress);
    if (visibilityST.isActive) scene.start();
    gsap.to(canvas, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' });
  }
  const loaderST = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom+=100%',
    end: 'max',
    onToggle: (self) => {
      if (!self.isActive) return;
      self.kill();
      loadScene();
    },
  });

  // ── Channel ticks jump to a service ──
  const onTickClick = (e) => {
    const i = Number(e.currentTarget.dataset.index);
    const st = tl.scrollTrigger;
    if (!st || Number.isNaN(i)) return;
    // Centre of service i's resting plateau
    const top = st.start + ((i + 0.5) / count) * (st.end - st.start);
    window.scrollTo({ top, behavior: 'smooth' });
  };
  ticks.forEach((t) => t.addEventListener('click', onTickClick));

  // ── Sound: ON by default ──
  // Browsers only start audio after a user gesture (click, tap, key; scroll
  // does not count). So "on" means: the toggle shows on, and the audio engine
  // unlocks on the first gesture anywhere on the page. Turning it off is
  // remembered for the next visit.
  const SOUND_KEY = 'sonido-dj:sound';
  const readPref = () => {
    try {
      return localStorage.getItem(SOUND_KEY);
    } catch {
      return null;
    }
  };
  const savePref = (v) => {
    try {
      localStorage.setItem(SOUND_KEY, v);
    } catch {
      /* private mode: just don't remember */
    }
  };
  let wantSound = readPref() !== 'off';

  function showSound(on) {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(on));
    if (soundLabel) soundLabel.textContent = (on ? soundBtn.dataset.labelOn : soundBtn.dataset.labelOff) ?? '';
  }

  async function unlockAudio({ playNow = false } = {}) {
    const ok = await audio.enable();
    if (!ok || disposed || !wantSound) return;
    // Only sound off if the mixer is on screen (not for a click in the intro)
    if (playNow || visibilityST.isActive) {
      audio.play(Math.max(0, active));
      scene?.pulse();
    }
  }

  const GESTURES = ['pointerdown', 'keydown', 'touchend'];
  const onFirstGesture = (e) => {
    // The toggle handles its own click
    if (soundBtn && e.target instanceof Node && soundBtn.contains(e.target)) return;
    removeGestureListeners();
    if (wantSound) unlockAudio();
  };
  const removeGestureListeners = () => {
    GESTURES.forEach((t) => document.removeEventListener(t, onFirstGesture, true));
  };
  if (wantSound) {
    showSound(true);
    GESTURES.forEach((t) => document.addEventListener(t, onFirstGesture, { capture: true, passive: true }));
  }

  const onSoundClick = async () => {
    if (!soundBtn) return;
    if (wantSound) {
      wantSound = false;
      savePref('off');
      audio.disable();
      showSound(false);
      return;
    }
    wantSound = true;
    savePref('on');
    removeGestureListeners();
    showSound(true);
    soundBtn.setAttribute('aria-busy', 'true');
    await unlockAudio({ playNow: true });
    soundBtn.removeAttribute('aria-busy');
  };
  soundBtn?.addEventListener('click', onSoundClick);

  setEntry(introST.progress);
  update(0);

  return () => {
    disposed = true;
    clearTimeout(soundTimer);
    soundBtn?.removeEventListener('click', onSoundClick);
    removeGestureListeners();
    ticks.forEach((t) => t.removeEventListener('click', onTickClick));
    tl.scrollTrigger?.kill();
    tl.kill();
    introST.kill();
    visibilityST.kill();
    loaderST.kill();
    scene?.dispose();
    scene = null;
    audio.dispose();
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', 'false');
      if (soundLabel) soundLabel.textContent = soundBtn.dataset.labelOff ?? '';
    }
    gsap.set([...panels, ...chrome], { clearProps: 'opacity,transform' });
    gsap.set(canvas, { clearProps: 'opacity,visibility' });
    section.classList.remove('is-enhanced');
  };
}
