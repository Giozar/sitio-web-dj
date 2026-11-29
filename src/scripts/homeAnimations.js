import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { initMixerExperience } from './mixer/mixerExperience.js';
import { initPackagesCarousel } from './packages/packagesCarousel.js';
import { initHeroMascot } from './mascot/heroMascot.js';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// Global defaults per gsap-core skill
gsap.defaults({ ease: 'power2.out' });

let ctx = null; // gsap.context() for proper cleanup

function killAnimations() {
  if (ctx) {
    ctx.revert();
    ctx = null;
  }
  ScrollTrigger.getAll().forEach(st => st.kill());
}

function initHomeAnimations() {
  // Per gsap-core skill: use gsap.matchMedia() for prefers-reduced-motion
  const mm = gsap.matchMedia();

  mm.add(
    {
      reduceMotion: '(prefers-reduced-motion: reduce)',
      noReduceMotion: '(prefers-reduced-motion: no-preference)',
      // Small screens, plus touch phones on their side (wide but short)
      isMobile: '(max-width: 768px), (max-height: 560px) and (pointer: coarse)',
      isDesktop: '(min-width: 769px)',
    },
    (context) => {
      const { reduceMotion, isMobile } = context.conditions;
      const navbar = document.getElementById('navbar');
      const fabWhatsapp = document.getElementById('floating-whatsapp');

      // Reduced motion: everything visible from the start. Still hide the
      // floating WhatsApp once the contact section (with the inline button)
      // is reached, so the two never show at once.
      if (reduceMotion) {
        if (navbar) navbar.classList.add('is-visible', 'is-opaque');
        if (fabWhatsapp) {
          fabWhatsapp.classList.add('is-visible');
          ScrollTrigger.create({
            trigger: '#contacto',
            start: 'top 75%',
            onEnter: () => fabWhatsapp.classList.add('is-hidden'),
            onLeaveBack: () => fabWhatsapp.classList.remove('is-hidden'),
          });
        }
        return;
      }

      // ── Elements ─────────────────────────────────────────
      const experience = document.querySelector('.scroll-experience');
      if (!experience) return;

      const bgImgWrapper = experience.querySelector('.scene-background');
      const bgOverlay    = experience.querySelector('.scene-bg-overlay');
      const entrance     = experience.querySelector('.scene--entrance');
      const s1Content    = experience.querySelector('#scene-content-s1');
      const s2Content    = experience.querySelector('#scene-content-s2');
      const s3People     = experience.querySelector('#scene-people-s3');
      const s3Content    = experience.querySelector('#scene-content-s3');
      const s4People     = experience.querySelector('#scene-people-s4');
      const s4Content    = experience.querySelector('#scene-content-s4');
      const s5People     = experience.querySelector('#scene-people-s5');
      const s5Content    = experience.querySelector('#scene-content-s5');
      const s6People     = experience.querySelector('#scene-people-s6');
      const s6Content    = experience.querySelector('#scene-content-s6');
      const s7Content    = experience.querySelector('#scene-content-s7');

      if (!entrance) return;

      // ── Initial states (use autoAlpha per gsap-core skill) ──
      gsap.set(entrance, { scale: 1, autoAlpha: 1, filter: 'blur(0px) brightness(1)' });
      gsap.set(bgImgWrapper, { scale: 1.05 });
      // Overlay starts lighter so the doorway reads vividly on load
      if (bgOverlay) gsap.set(bgOverlay, { opacity: 0.85 });
      gsap.set(s1Content, { autoAlpha: 1 });
      // Use autoAlpha instead of opacity — sets visibility:hidden at 0, prevents ghost clicks
      gsap.set([s2Content, s3Content, s4Content, s5Content, s6Content, s7Content], { autoAlpha: 0 });
      gsap.set([s3People, s4People, s5People, s6People], { autoAlpha: 0 });

      // ── Skip-intro arrow: glide to the brand scene (navbar appears there) ──
      // Defined here, wired after the timeline exists (below).
      const skipBtn = experience.querySelector('.scene-skip');

      // ── Hero DJ mascot (3D, lazy-loaded after page load) ──
      const mascot = initHeroMascot();

      // ── Floating loops on people (GPU transforms only) ────
      // Per gsap-performance: animate transform only, reuse animations
      const peopleImgs = [
        experience.querySelector('#scene-people-s3 img'),
        experience.querySelector('#scene-people-s4 img'),
        experience.querySelector('#scene-people-s5 img'),
        experience.querySelector('#scene-people-s6 img'),
      ];
      peopleImgs.forEach((img, i) => {
        if (!img) return;
        gsap.to(img, {
          y: -10,
          duration: 2.5 + i * 0.3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          delay: i * 0.4,
        });
      });

      // ── Main scrub timeline ───────────────────────────────
      // Per gsap-scrolltrigger: ScrollTrigger on the TIMELINE, not on child tweens
      const unit = 1 / 7;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '#inicio',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.2,
          // Per gsap-scrolltrigger: use onUpdate for progress-based UI changes
          onUpdate: (self) => {
            // Navbar + floating WhatsApp appear together at the brand scene (85%)
            const revealed = self.progress >= 0.85;
            if (navbar) navbar.classList.toggle('is-visible', revealed);
            if (fabWhatsapp) fabWhatsapp.classList.toggle('is-visible', revealed);

            // The mascot only renders while the first scene is visible
            mascot.setActive(self.progress < 0.1);

            // s7 pointer events
            if (s7Content) {
              s7Content.classList.toggle('is-visible', self.progress >= 0.87);
            }
          },
        },
      });

      // ── Scene 1 → 2: Approach entrance ───────────────────
      tl.addLabel('entrance', 0)
        // Entrance zoom — use x/y/scale/autoAlpha per performance skill
        .to(entrance, {
          scale: 3.5,
          autoAlpha: 0,
          filter: 'blur(8px) brightness(2)',
          ease: 'power2.in',
          duration: unit,
        }, 'entrance')
        .to(bgImgWrapper, {
          scale: 1.1,
          ease: 'none',
          duration: unit,
        }, 'entrance')
        // Deepen the cinematic overlay as the entrance brightens behind the
        // hero copy — smooth, scrubbed, no flashing between contrast states
        .to(bgOverlay, {
          opacity: 1,
          ease: 'none',
          duration: unit,
        }, 'entrance')
        .to(s1Content, {
          autoAlpha: 0,
          y: -30,
          ease: 'power2.in',
          duration: unit * 0.6,
        }, 'entrance')

      // ── Scene 2: Welcome ──────────────────────────────────
      .addLabel('welcome', unit * 1)
        .fromTo(s2Content,
          { autoAlpha: 0, y: 40 },
          { autoAlpha: 1, y: 0, duration: unit * 0.5 },
          'welcome'
        )
        .to(s2Content, {
          autoAlpha: 0,
          y: -30,
          ease: 'power2.in',
          duration: unit * 0.35,
        }, `welcome+=${unit * 0.75}`)

      // ── Scene 3: Private party — dolly from depth ─────────
      .addLabel('private-party', unit * 2)
        // People: emerge from far (small → slightly larger)
        .fromTo(s3People,
          { autoAlpha: 0, scale: 0.85 },
          { autoAlpha: 1, scale: 0.95, ease: 'power2.out', duration: unit * 0.32 },
          'private-party'
        )
        // People: dolly approach (scale grows linearly with scroll)
        .to(s3People,
          { scale: 1.12, ease: 'none', duration: unit * 0.40 },
          `private-party+=${unit * 0.32}`
        )
        // People: pass through / fade out (zoom-past)
        .to(s3People,
          { scale: 1.25, autoAlpha: 0, ease: 'power1.in', duration: unit * 0.33 },
          `private-party+=${unit * 0.72}`
        )
        // Text: enter (no scale — stays readable)
        .fromTo(s3Content,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: unit * 0.38 },
          `private-party+=${unit * 0.10}`
        )
        // Text: exit
        .to(s3Content,
          { autoAlpha: 0, y: -15, ease: 'power2.in', duration: unit * 0.28 },
          `private-party+=${unit * 0.68}`
        )

      // ── Scene 4: Quinceañera — emerges behind s3 exit ─────
      .addLabel('quinceanera', unit * 3)
        // People: start unit*0.10 early → solapada with s3 fade-out
        .fromTo(s4People,
          { autoAlpha: 0, scale: 0.85 },
          { autoAlpha: 1, scale: 0.95, ease: 'power2.out', duration: unit * 0.32 },
          `quinceanera-=${unit * 0.10}`
        )
        .to(s4People,
          { scale: 1.12, ease: 'none', duration: unit * 0.40 },
          `quinceanera+=${unit * 0.22}`
        )
        .to(s4People,
          { scale: 1.25, autoAlpha: 0, ease: 'power1.in', duration: unit * 0.33 },
          `quinceanera+=${unit * 0.62}`
        )
        .fromTo(s4Content,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: unit * 0.38 },
          'quinceanera'
        )
        .to(s4Content,
          { autoAlpha: 0, y: -15, ease: 'power2.in', duration: unit * 0.28 },
          `quinceanera+=${unit * 0.58}`
        )

      // ── Scene 5: Wedding — emerges behind s4 exit ─────────
      .addLabel('wedding', unit * 4)
        .fromTo(s5People,
          { autoAlpha: 0, scale: 0.85 },
          { autoAlpha: 1, scale: 0.95, ease: 'power2.out', duration: unit * 0.32 },
          `wedding-=${unit * 0.10}`
        )
        .to(s5People,
          { scale: 1.12, ease: 'none', duration: unit * 0.40 },
          `wedding+=${unit * 0.22}`
        )
        .to(s5People,
          { scale: 1.25, autoAlpha: 0, ease: 'power1.in', duration: unit * 0.33 },
          `wedding+=${unit * 0.62}`
        )
        .fromTo(s5Content,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: unit * 0.38 },
          'wedding'
        )
        .to(s5Content,
          { autoAlpha: 0, y: -15, ease: 'power2.in', duration: unit * 0.28 },
          `wedding+=${unit * 0.58}`
        )

      // ── Scene 6: Corporate — emerges behind s5 exit ───────
      .addLabel('corporate', unit * 5)
        .fromTo(s6People,
          { autoAlpha: 0, scale: 0.85 },
          { autoAlpha: 1, scale: 0.95, ease: 'power2.out', duration: unit * 0.32 },
          `corporate-=${unit * 0.10}`
        )
        .to(s6People,
          { scale: 1.12, ease: 'none', duration: unit * 0.40 },
          `corporate+=${unit * 0.22}`
        )
        .to(s6People,
          { scale: 1.25, autoAlpha: 0, ease: 'power1.in', duration: unit * 0.33 },
          `corporate+=${unit * 0.62}`
        )
        .fromTo(s6Content,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: unit * 0.38 },
          'corporate'
        )
        .to(s6Content,
          { autoAlpha: 0, y: -15, ease: 'power2.in', duration: unit * 0.28 },
          `corporate+=${unit * 0.58}`
        )

      // ── Scene 7: Brand reveal ─────────────────────────────
      .addLabel('brand', unit * 6)
        .fromTo(s7Content,
          { autoAlpha: 0, scale: 0.97 },
          { autoAlpha: 1, scale: 1, duration: unit * 0.8 },
          'brand'
        );

      // ── Outro: shockwaves blend the hall into #servicios ──
      // Rings ripple out from under the brand (echoing the mixer's own
      // shockwaves) while the black "void" swallows the hall. It finishes
      // (~6.55 units) before #servicios starts overlapping the intro (its
      // -20svh margin), so the mixer's edge rises over a frame that is already black.
      const outroVoid = experience.querySelector('.scene-outro__void');
      const outroRings = experience.querySelectorAll('.scene-outro__ring');
      if (outroVoid && outroRings.length) {
        gsap.set(outroVoid, { scale: 0, autoAlpha: 1 });
        gsap.set(outroRings, { scale: 0.04, autoAlpha: 0 });

        tl.addLabel('outro', unit * 6.0);
        outroRings.forEach((ring, i) => {
          const at = unit * (i * 0.08);
          tl.fromTo(ring, { scale: 0.04 }, { scale: 1.25, ease: 'power1.out', duration: unit * 0.4 }, `outro+=${at}`)
            .fromTo(ring, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', duration: unit * 0.08 }, `outro+=${at}`)
            .to(ring, { autoAlpha: 0, ease: 'power1.in', duration: unit * 0.3 }, `outro+=${at + unit * 0.15}`);
        });
        tl.fromTo(outroVoid,
          { scale: 0 },
          { scale: 2.1, ease: 'power1.in', duration: unit * 0.45 },
          `outro+=${unit * 0.1}`
        );
      }

      // Brand scene point: 6.5 units → "Sonido DJ" almost fully in, navbar on
      const SKIP_TO = unit * 6.5;
      const onSkip = () => {
        const st = tl.scrollTrigger;
        if (!st) return;
        const y = st.start + (SKIP_TO / tl.duration()) * (st.end - st.start);
        // CSS smooth scrolling would fight the per-frame scrollTo: pause it
        const root = document.documentElement;
        const prev = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        gsap.to(window, {
          scrollTo: { y, autoKill: true }, // the user's own scroll interrupts it
          duration: 2.2,
          ease: 'power2.inOut',
          onComplete: () => (root.style.scrollBehavior = prev),
          onInterrupt: () => (root.style.scrollBehavior = prev),
        });
      };
      skipBtn?.addEventListener('click', onSkip);

      // ── #servicios: scroll-driven 3D mixer (lazy-loads Three.js) ──
      // Created before the triggers below so they measure the tall layout.
      const cleanupMixer = initMixerExperience({ mobile: Boolean(isMobile) });
      // ── #paquetes: CD-case deck (shuffles on scroll, opens on click) ──
      const cleanupPackages = initPackagesCarousel();

      // ── Navbar: more opaque after scrolling past hero ─────
      ScrollTrigger.create({
        trigger: '#servicios',
        start: 'top 85%',
        onEnter: () => navbar?.classList.add('is-opaque'),
        onLeaveBack: () => {
          if (navbar?.classList.contains('is-visible')) {
            navbar.classList.remove('is-opaque');
          }
        },
      });

      // ── Floating WhatsApp: hide at the contact section so only the
      //    inline "Escríbenos por WhatsApp" button shows at the end ──
      if (fabWhatsapp) {
        ScrollTrigger.create({
          trigger: '#contacto',
          start: 'top 75%',
          onEnter: () => fabWhatsapp.classList.add('is-hidden'),
          onLeaveBack: () => fabWhatsapp.classList.remove('is-hidden'),
        });
      }

      // ── #nosotros: background depth (smoke sinks, sound wave rises) ──
      const aboutST = { trigger: '#nosotros', start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.about-section__smoke-layer', { yPercent: -12 }, { yPercent: 18, ease: 'none', scrollTrigger: aboutST });
      gsap.fromTo('.about-section__sound', { yPercent: 30 }, { yPercent: -30, ease: 'none', scrollTrigger: { ...aboutST } });

      // Per gsap-scrolltrigger: use ScrollTrigger.batch() for reveal-on-enter elements
      ScrollTrigger.batch('.reveal-on-enter', {
        start: 'top 88%',
        once: false,
        onEnter: (elements) => {
          gsap.to(elements, {
            autoAlpha: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.8,
          });
        },
      });
      // Set initial state for batch targets
      gsap.set('.reveal-on-enter', { autoAlpha: 0, y: 32 });

      // ── Stats as EQ channels: counter + LED bars (enter-viewport once) ──
      // The markup ships the real number and bars at their level (no-JS and
      // reduced-motion show that); here they start at 0, rise together, then
      // the bars keep bouncing below the peak marker (= the real value).
      const stats = document.querySelectorAll('.stat[data-count]');
      const channels = []; // { tweens, live }
      let bouncesActive = false;
      const syncBounces = () => channels.forEach((ch) => {
        ch.tweens.forEach((tw) => (bouncesActive && ch.live ? tw.play() : tw.pause()));
      });
      stats.forEach((stat) => {
        const target = parseInt(stat.getAttribute('data-count') || '0', 10);
        const level = parseFloat(stat.getAttribute('data-level') || '0');
        const segments = parseInt(stat.getAttribute('data-segments') || '18', 10);
        const valueEl = stat.querySelector('.stat__value');
        const bars = Array.from(stat.querySelectorAll('.stat__bar'));
        if (!valueEl) return;

        // Snap to whole LED segments so the meter steps like real hardware
        const setFill = (bar, v) => {
          bar.style.setProperty('--fill', String(Math.round(gsap.utils.clamp(0, 1, v) * segments) / segments));
        };
        const meters = bars.map(() => ({ v: 0 }));
        valueEl.textContent = '0';
        bars.forEach((bar) => setFill(bar, 0));

        // Live bounce per bar (L/R differ); created paused here so the
        // matchMedia context reverts it
        const channel = { tweens: [], live: false };
        channels.push(channel);
        bars.forEach((bar, j) => {
          channel.tweens.push(gsap.to(meters[j], {
            v: () => level * gsap.utils.random(0.72, 1),
            duration: () => gsap.utils.random(0.16, 0.38),
            ease: 'power1.inOut',
            repeat: -1,
            repeatRefresh: true,
            paused: true,
            onUpdate: () => setFill(bar, meters[j].v),
          }));
        });

        ScrollTrigger.create({
          trigger: stat,
          start: 'top 82%',
          once: true,
          onEnter: () => {
            gsap.to({ val: 0 }, {
              val: target,
              duration: 2,
              ease: 'power2.out',
              onUpdate: function () {
                valueEl.textContent = Math.round(this.targets()[0].val).toString();
              },
              onComplete: function () {
                valueEl.textContent = target.toString();
              },
            });
            bars.forEach((bar, j) => {
              gsap.to(meters[j], {
                v: level,
                duration: 1.6,
                delay: j * 0.06,
                ease: 'power3.out',
                onUpdate: () => setFill(bar, meters[j].v),
                onComplete: () => {
                  if (j !== bars.length - 1) return;
                  channel.live = true;
                  syncBounces();
                },
              });
            });
          },
        });
      });

      // Bounce only while the stats are on screen
      const statsWrap = document.querySelector('.about-section__stats');
      if (statsWrap && channels.length) {
        ScrollTrigger.create({
          trigger: statsWrap,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => {
            bouncesActive = self.isActive;
            syncBounces();
          },
        });
      }

      // Cleanup function returned to matchMedia (called automatically on revert)
      return () => {
        skipBtn?.removeEventListener('click', onSkip);
        mascot.cleanup();
        cleanupMixer();
        cleanupPackages();
        ScrollTrigger.getAll().forEach(st => st.kill());
      };
    }
  );

  // Store matchMedia instance for cleanup
  return mm;
}

let mmInstance = null;

// Astro View Transitions lifecycle
document.addEventListener('astro:page-load', () => {
  if (mmInstance) mmInstance.revert();
  mmInstance = initHomeAnimations();
});

document.addEventListener('astro:before-swap', () => {
  if (mmInstance) {
    mmInstance.revert();
    mmInstance = null;
  }
  ScrollTrigger.getAll().forEach(st => st.kill());
});

// Initial load (non-SPA)
mmInstance = initHomeAnimations();
