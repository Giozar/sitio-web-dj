<template>
  <div class="mobile-menu-wrap">
    <button
      class="hamburger"
      :class="{ 'hamburger--open': isOpen }"
      :aria-expanded="isOpen"
      aria-controls="mobile-nav"
      :aria-label="isOpen ? closeLabel : openLabel"
      @click="toggle"
    >
      <span class="hamburger__line" />
      <span class="hamburger__line" />
      <span class="hamburger__line" />
    </button>

    <Transition name="menu">
      <nav
        v-if="isOpen"
        id="mobile-nav"
        class="mobile-nav"
        role="dialog"
        aria-modal="true"
        :aria-label="openLabel"
        @keydown.esc="close"
      >
        <ul class="mobile-nav__list" role="list">
          <li v-for="(item, i) in items" :key="i">
            <a
              :href="item.href"
              class="mobile-nav__link"
              @click="close"
            >{{ item.label }}</a>
          </li>
        </ul>
        <a :href="ctaHref" class="mobile-nav__cta" @click="close">{{ ctaLabel }}</a>
      </nav>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue';

const props = defineProps<{
  items: { label: string; href: string }[];
  ctaLabel: string;
  ctaHref: string;
  openLabel: string;
  closeLabel: string;
}>();

const isOpen = ref(false);

function toggle() {
  isOpen.value = !isOpen.value;
}

function close() {
  isOpen.value = false;
}

watch(isOpen, (val) => {
  document.body.style.overflow = val ? 'hidden' : '';
});

onUnmounted(() => {
  document.body.style.overflow = '';
});
</script>

<style scoped>
.mobile-menu-wrap {
  display: contents;
}

/* Hamburger */
.hamburger {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 40px;
  height: 40px;
  padding: 6px;
  border: 1px solid rgba(155, 48, 255, 0.3);
  border-radius: 8px;
  background: rgba(3, 0, 7, 0.5);
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.hamburger:hover {
  border-color: rgba(155, 48, 255, 0.7);
  background: rgba(61, 0, 112, 0.3);
}

.hamburger:focus-visible {
  outline: 2px solid #9b30ff;
  outline-offset: 3px;
}

.hamburger__line {
  width: 100%;
  height: 1.5px;
  background: #fff;
  border-radius: 2px;
  transition: transform 0.3s cubic-bezier(0.16,1,0.3,1), opacity 0.3s;
  transform-origin: center;
}

.hamburger--open .hamburger__line:nth-child(1) {
  transform: translateY(6.5px) rotate(45deg);
}
.hamburger--open .hamburger__line:nth-child(2) {
  opacity: 0;
  transform: scaleX(0);
}
.hamburger--open .hamburger__line:nth-child(3) {
  transform: translateY(-6.5px) rotate(-45deg);
}

/* Mobile nav panel */
.mobile-nav {
  position: fixed;
  inset: 0;
  top: 0;
  z-index: 90;
  background: rgba(3, 0, 7, 0.97);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.5rem;
  padding: 2rem;
}

.mobile-nav__list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  list-style: none;
  padding: 0;
  margin: 0;
  width: 100%;
}

.mobile-nav__link {
  font-family: 'Playfair Display Variable', Georgia, serif;
  font-size: clamp(1.75rem, 7vw, 2.5rem);
  color: rgba(255,255,255,0.85);
  text-decoration: none;
  letter-spacing: 0.02em;
  transition: color 0.2s, text-shadow 0.2s;
  display: block;
  text-align: center;
}

.mobile-nav__link:hover,
.mobile-nav__link:focus-visible {
  color: #fff;
  text-shadow: 0 0 20px rgba(196,0,176,0.6);
}

.mobile-nav__cta {
  display: inline-flex;
  align-items: center;
  padding: 0.85em 2.5em;
  border-radius: 9999px;
  background: linear-gradient(135deg, #7b00e0, #ff00c8);
  color: #fff;
  font-family: 'Manrope Variable', system-ui, sans-serif;
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  box-shadow: 0 4px 24px rgba(196, 0, 176, 0.4);
  transition: box-shadow 0.2s, transform 0.2s;
}

.mobile-nav__cta:hover {
  box-shadow: 0 6px 36px rgba(196, 0, 176, 0.6);
  transform: translateY(-1px);
}

/* Vue transitions */
.menu-enter-active,
.menu-leave-active {
  transition: opacity 0.35s cubic-bezier(0.16,1,0.3,1),
              transform 0.35s cubic-bezier(0.16,1,0.3,1);
}
.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: scale(1.02);
}
</style>
