/**
 * Scroll controller for the #paquetes CD-case deck.
 *
 * - One scrubbed timeline on the section drives p (0 → count), remapped to a
 *   deck position s (0 → count-1) with a resting plateau per package.
 * - The deck is cyclic, like cards in hand: the front case is pulled out to
 *   the side and tucked behind the others while the next one comes forward.
 * - Clicking the front case opens its lid (tracklist + CTA). Scrolling away
 *   from it, Escape, "Close" or a click outside closes it again.
 * - Sideways trackpad scroll and horizontal swipes also move the deck.
 * - Returns a cleanup function (called from the matchMedia revert in
 *   homeAnimations.js, also on astro:before-swap).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Keep in sync with the portrait media query in PackagesSection.astro
const STACK_MQ = '(orientation: portrait)';

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const smooth = (t) => t * t * (3 - 2 * t);

// Share of each package's scroll where the deck rests (each side). Short on
// purpose: the deck should follow the scroll, and snapping settles it.
const REST = 0.1;
const clamp01 = gsap.utils.clamp(0, 1);
const lerp = (a, b, t) => a + (b - a) * t;

/** p (0 → count) → s (0 → count-1) with a plateau on every package. */
function toDeckPosition(p, count) {
  const last = count - 1;
  const q = Math.min(last, Math.max(0, p - 0.5));
  if (q >= last) return last;
  const i = Math.floor(q);
  return i + smooth(clamp01((q - i - REST) / (1 - REST * 2)));
}

/** Resting pose for depth k in the deck (x/y in % of the case size). */
function deckPose(k, stacked) {
  return {
    x: k * (stacked ? 5 : 9),
    y: -k * (stacked ? 5 : 4),
    z: -k * 80,
    ry: (stacked ? 10 : 18) - k * 4,
    rz: k * (stacked ? 3 : 4.5),
  };
}

export function initPackagesCarousel() {
  const section = document.getElementById('paquetes');
  const deck = section?.querySelector('.cases__deck');
  if (!section || !deck) return () => {};

  const cases = Array.from(section.querySelectorAll('.case'));
  const count = cases.length;
  if (count < 2) return () => {};

  const toggles = cases.map((c) => c.querySelector('.case__toggle'));
  const closers = cases.map((c) => c.querySelector('.case__close'));
  const ctas = cases.map((c) => c.querySelector('.case__cta'));
  const insides = cases.map((c) => Array.from(c.querySelectorAll('.case__tray, .case__booklet')));
  const nav = section.querySelector('.cases__nav');
  const arrows = Array.from(section.querySelectorAll('.cases__arrow'));
  const currentEl = section.querySelector('.cases__current');

  section.classList.add('is-enhanced');
  [...toggles, ...closers, nav].forEach((el) => el && (el.hidden = false));
  insides.flat().forEach((el) => (el.inert = true));

  const mq = window.matchMedia(STACK_MQ);
  let stacked = mq.matches;
  const opens = cases.map(() => ({ v: 0 }));
  let s = 0;
  let entry = 0;
  let active = -1;
  let openIndex = -1;
  // Portrait: px to move an open case from the deck's centre to the centre of
  // the stage below the navbar (header and arrows hide while it is open)
  let openShiftY = 0;
  const stage = section.querySelector('.cases__stage');
  function measure() {
    if (!stage) return;
    const st = stage.getBoundingClientRect();
    const dk = deck.getBoundingClientRect();
    // Centre of the area below the fixed navbar
    const navH = parseFloat(getComputedStyle(section).getPropertyValue('--nav-height')) || 0;
    const target = st.top + navH + (st.height - navH) / 2;
    openShiftY = target - (dk.top + dk.height / 2);
  }

  function render() {
    const dim = Math.max(...opens.map((o) => o.v));
    cases.forEach((el, j) => {
      const o = opens[j].v;
      const k = (((j - s) % count) + count) % count;
      let pose;
      let zIndex;
      if (k <= count - 1) {
        pose = deckPose(k, stacked);
        zIndex = 10 + Math.round((count - k) * 10);
      } else {
        // Front case being swapped: pulled out sideways, tucked at the back
        const u = count - k; // 0 → 1
        const e = smoother(u);
        const arc = Math.sin(Math.PI * u);
        const a = deckPose(0, stacked);
        const b = deckPose(count - 1, stacked);
        pose = {
          x: lerp(a.x, b.x, e) + arc * (stacked ? 70 : 95),
          y: lerp(a.y, b.y, e) - arc * 8,
          z: lerp(a.z, b.z, e) + arc * 60,
          ry: lerp(a.ry, b.ry, e) - arc * 34,
          rz: lerp(a.rz, b.rz, e) - arc * 12,
        };
        zIndex = u < 0.5 ? 100 : 1;
      }

      // Cards are dealt up from below as the section enters
      const dealt = smoother(clamp01(entry * 1.8 - Math.min(k, count - 1) * 0.35));
      pose.y += (1 - dealt) * 130;
      pose.rz += (1 - dealt) * -10;

      // Opening: face the viewer, come forward and centre the open case
      pose.ry = lerp(pose.ry, 4, o);
      pose.rz = lerp(pose.rz, 0, o);
      pose.z += o * 70 - (dim - o) * 120;
      if (stacked) pose.y += o * 50;
      else pose.x += o * 50;
      if (o > 0) zIndex = 200;

      gsap.set(el, {
        xPercent: pose.x,
        yPercent: pose.y,
        z: pose.z,
        rotationY: pose.ry,
        rotationZ: pose.rz,
        y: stacked ? openShiftY * o : 0,
        zIndex,
        '--open': o,
        '--dim': (dim - o) * 0.55,
      });
    });
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    cases.forEach((c, j) => c.classList.toggle('is-front', j === i));
    if (currentEl) currentEl.textContent = String(i + 1).padStart(2, '0');
    // Stage lights take the front package's colours (transitioned in CSS)
    section.style.setProperty('--stage-a', cases[i].style.getPropertyValue('--accent-a'));
    section.style.setProperty('--stage-b', cases[i].style.getPropertyValue('--accent-b'));
    arrows.forEach((btn) => {
      const next = i + Number(btn.dataset.dir);
      btn.disabled = next < 0 || next > count - 1;
    });
  }

  function open(i) {
    if (openIndex !== -1 && openIndex !== i) close(openIndex);
    openIndex = i;
    section.classList.add('has-opened');
    measure();
    cases[i].classList.add('is-open');
    section.classList.add('has-open');
    toggles[i]?.setAttribute('aria-expanded', 'true');
    insides[i].forEach((el) => (el.inert = false));
    gsap.to(opens[i], { v: 1, duration: 0.95, ease: 'power3.inOut', overwrite: true, onUpdate: render });
  }

  function close(i, { restoreFocus = false } = {}) {
    if (openIndex === i) openIndex = -1;
    if (openIndex === -1) section.classList.remove('has-open');
    const hadFocus = cases[i].contains(document.activeElement);
    cases[i].classList.remove('is-open');
    toggles[i]?.setAttribute('aria-expanded', 'false');
    insides[i].forEach((el) => (el.inert = true));
    if (hadFocus || restoreFocus) toggles[i]?.focus({ preventScroll: true });
    gsap.to(opens[i], { v: 0, duration: 0.6, ease: 'power2.inOut', overwrite: true, onUpdate: render });
  }

  // ── Scrubbed deck ──
  const proxy = { p: 0 };
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.7,
      // When the scroll stops, glide to the nearest package (or the edges, so
      // leaving the section is never fought)
      snap: {
        snapTo: [0, ...cases.map((_, i) => (i + 0.5) / count), 1],
        duration: { min: 0.3, max: 0.7 },
        delay: 0.08,
        ease: 'power2.inOut',
      },
    },
  });
  tl.to(proxy, {
    p: count,
    ease: 'none',
    duration: 1,
    onUpdate: () => {
      s = toDeckPosition(proxy.p, count);
      // Scrolling on without clicking closes the case and keeps shuffling
      if (openIndex !== -1 && Math.abs(s - openIndex) > 0.06) close(openIndex);
      setActive(Math.round(s));
      // The "open me" hint only shows while the deck is at rest
      section.classList.toggle('is-moving', Math.abs(s - Math.round(s)) > 0.02);
      render();
    },
  });

  const entryST = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'top 15%',
    onUpdate: (self) => {
      entry = self.progress;
      section.style.setProperty('--entry', entry.toFixed(3));
      render();
    },
    onLeave: () => {
      entry = 1;
      section.style.setProperty('--entry', '1');
      render();
    },
  });
  entry = entryST.progress;
  section.style.setProperty('--entry', entry.toFixed(3));

  // Light animations only run while the stage is on screen
  const liveST = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => section.classList.toggle('is-live', self.isActive),
  });
  section.classList.toggle('is-live', liveST.isActive);

  /** Scroll to the centre of package i's resting plateau. */
  function goTo(i) {
    const st = tl.scrollTrigger;
    if (!st) return;
    const target = gsap.utils.clamp(0, count - 1, i);
    window.scrollTo({ top: st.start + ((target + 0.5) / count) * (st.end - st.start), behavior: 'smooth' });
  }

  // ── Events ──
  const onToggle = (e) => {
    const i = toggles.indexOf(e.currentTarget);
    if (Math.abs(s - i) > 0.15) {
      goTo(i); // a case behind the front one: bring it forward
      return;
    }
    if (openIndex === i) {
      close(i);
      return;
    }
    open(i);
    // Keyboard users land on the CTA once the lid is open
    if (e.detail === 0) window.setTimeout(() => ctas[i]?.focus({ preventScroll: true }), 500);
  };
  const onClose = (e) => close(closers.indexOf(e.currentTarget), { restoreFocus: true });
  const onArrow = (e) => goTo(active + Number(e.currentTarget.dataset.dir));
  const onKey = (e) => {
    if (e.key === 'Escape' && openIndex !== -1) close(openIndex, { restoreFocus: true });
  };
  // Click outside the open case closes it
  const onDeckPointer = (e) => {
    if (openIndex === -1) return;
    if (!cases[openIndex].contains(e.target)) close(openIndex);
  };

  // Sideways trackpad / mouse scroll moves the deck (within the section)
  const onWheel = (e) => {
    const st = tl.scrollTrigger;
    if (!st || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
    e.preventDefault();
    window.scrollTo({ top: gsap.utils.clamp(st.start, st.end, window.scrollY + e.deltaX) });
  };

  // Horizontal swipe = next / previous package (vertical stays native)
  let swipe = null;
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse') return;
    swipe = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) goTo(active + (dx < 0 ? 1 : -1));
  };
  const onPointerCancel = () => (swipe = null);

  const onMq = () => {
    stacked = mq.matches;
    measure();
    render();
  };
  const onResize = () => {
    measure();
    render();
  };

  toggles.forEach((t) => t?.addEventListener('click', onToggle));
  closers.forEach((c) => c?.addEventListener('click', onClose));
  arrows.forEach((a) => a.addEventListener('click', onArrow));
  section.addEventListener('keydown', onKey);
  deck.addEventListener('pointerdown', onDeckPointer);
  deck.addEventListener('wheel', onWheel, { passive: false });
  deck.addEventListener('pointerdown', onPointerDown);
  deck.addEventListener('pointerup', onPointerUp);
  deck.addEventListener('pointercancel', onPointerCancel);
  mq.addEventListener('change', onMq);
  window.addEventListener('resize', onResize);

  setActive(0);
  measure();
  render();

  return () => {
    toggles.forEach((t) => t?.removeEventListener('click', onToggle));
    closers.forEach((c) => c?.removeEventListener('click', onClose));
    arrows.forEach((a) => a.removeEventListener('click', onArrow));
    section.removeEventListener('keydown', onKey);
    deck.removeEventListener('pointerdown', onDeckPointer);
    deck.removeEventListener('wheel', onWheel);
    deck.removeEventListener('pointerdown', onPointerDown);
    deck.removeEventListener('pointerup', onPointerUp);
    deck.removeEventListener('pointercancel', onPointerCancel);
    mq.removeEventListener('change', onMq);
    window.removeEventListener('resize', onResize);
    gsap.killTweensOf(opens);
    tl.scrollTrigger?.kill();
    tl.kill();
    entryST.kill();
    liveST.kill();
    gsap.set(cases, { clearProps: 'transform,zIndex,--open,--dim' });
    cases.forEach((c) => c.classList.remove('is-open', 'is-front'));
    section.classList.remove('is-moving', 'has-opened');
    toggles.forEach((t) => t?.setAttribute('aria-expanded', 'false'));
    [...toggles, ...closers, nav].forEach((el) => el && (el.hidden = true));
    insides.flat().forEach((el) => (el.inert = false));
    section.classList.remove('is-enhanced', 'is-live', 'has-open');
    section.style.removeProperty('--stage-a');
    section.style.removeProperty('--stage-b');
    section.style.removeProperty('--entry');
  };
}
