/**
 * Hero mascot controller (the 3D DJ robot above "Desplázate para entrar").
 *
 * Three.js is only imported once the page has fully loaded and the browser is
 * idle, so it never competes with the hero images (LCP). The render loop runs
 * only while the first scene is on screen (setActive from the intro timeline).
 * Without WebGL, or if the scene fails, the canvas simply stays hidden.
 */
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function initHeroMascot() {
  const canvas = document.querySelector('.scene-mascot');
  const noop = { setActive() {}, cleanup() {} };
  if (!(canvas instanceof HTMLCanvasElement) || !hasWebGL()) return noop;

  let scene = null;
  let disposed = false;
  let active = true;
  let idleId = 0;

  async function load() {
    try {
      const { createMascotScene } = await import('./mascotScene.js');
      if (disposed) return;
      scene = createMascotScene(canvas);
    } catch (err) {
      console.warn('[mascot] 3D unavailable', err);
      return;
    }
    canvas.classList.add('is-ready');
    if (active) scene.start();
  }

  const schedule = () => {
    const idle = window.requestIdleCallback ?? ((cb) => window.setTimeout(cb, 300));
    idleId = idle(load, { timeout: 1500 });
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });

  return {
    setActive(v) {
      if (v === active) return;
      active = v;
      if (v) scene?.start();
      else scene?.stop();
    },
    cleanup() {
      disposed = true;
      window.removeEventListener('load', schedule);
      (window.cancelIdleCallback ?? window.clearTimeout)(idleId);
      scene?.dispose();
      scene = null;
      canvas.classList.remove('is-ready');
    },
  };
}
