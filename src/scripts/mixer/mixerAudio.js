/**
 * Tiny Web Audio engine for the mixer's one-shot DJ effects.
 *
 * Browsers only allow audio after a user gesture (scroll does not count), so
 * nothing is created or downloaded until enable() runs from a click.
 * Sound is off by default and never starts on its own.
 */
const BASE = '/assets/audio/';

// Same order as strings.services.items (see public/assets/audio/CREDITS.md)
export const SERVICE_SOUNDS = ['scratch', 'pad', 'drop', 'glitch', 'riser', 'sweep', 'airhorn'];

export function createMixerAudio() {
  let ctx = null;
  let master = null;
  let enabled = false;
  let loading = null;
  let current = null;
  const buffers = new Map();

  async function load() {
    await Promise.all(
      SERVICE_SOUNDS.map(async (name) => {
        try {
          const res = await fetch(`${BASE}${name}.m4a`);
          if (!res.ok) return;
          buffers.set(name, await ctx.decodeAudioData(await res.arrayBuffer()));
        } catch {
          // A missing or undecodable file just stays silent
        }
      }),
    );
  }

  function stopCurrent(fade = 0.12) {
    if (!current || !ctx) return;
    const { src, gain } = current;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fade);
    try {
      src.stop(t + fade + 0.02);
    } catch {
      /* already stopped */
    }
    current = null;
  }

  return {
    get enabled() {
      return enabled;
    },

    /** Must be called from a user gesture (click / keypress). */
    async enable() {
      if (!ctx) {
        const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.7;
        master.connect(ctx.destination);
      }
      await ctx.resume();
      enabled = true;
      loading ??= load();
      await loading;
      return true;
    },

    disable() {
      enabled = false;
      stopCurrent(0.2);
    },

    /** Play the sound for a service index; replaces whatever is playing. */
    play(index) {
      if (!enabled || !ctx) return;
      const buffer = buffers.get(SERVICE_SOUNDS[index]);
      if (!buffer) return;
      stopCurrent();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 1;
      src.connect(gain).connect(master);
      src.start();
      src.onended = () => {
        if (current?.src === src) current = null;
      };
      current = { src, gain };
    },

    dispose() {
      enabled = false;
      stopCurrent(0.05);
      ctx?.close();
      ctx = null;
      buffers.clear();
    },
  };
}
