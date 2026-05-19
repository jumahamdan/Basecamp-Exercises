<template>
  <aside
    class="sidebar"
    :class="{ 'is-collapsed': collapsed }"
    :aria-label="t('nav.subtitle')"
  >
    <!-- Brand + collapse toggle -->
    <div class="brand">
      <div class="brand-mark" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5"/>
          <rect x="14" y="3" width="7" height="7" rx="1.5"/>
          <rect x="3" y="14" width="7" height="7" rx="1.5"/>
          <rect x="14" y="14" width="7" height="7" rx="1.5"/>
        </svg>
      </div>
      <div class="brand-text">
        <div class="brand-name">{{ t('nav.companyName') }}</div>
        <div class="brand-sub">{{ t('nav.subtitle') }}</div>
      </div>
      <button
        class="collapse-btn"
        type="button"
        :aria-label="collapsed ? t('nav.expand') : t('nav.collapse')"
        :title="collapsed ? t('nav.expand') : t('nav.collapse')"
        @click="toggle"
      >
        <svg
          width="14" height="14"
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"
          :style="{ transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)' }"
        >
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
    </div>

    <!-- Primary nav -->
    <nav class="nav" :aria-label="t('nav.overview')">
      <router-link
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        active-class="is-active"
        :title="collapsed ? t(item.labelKey) : null"
      >
        <span class="nav-icon" aria-hidden="true" v-html="item.icon"></span>
        <span class="nav-label">{{ t(item.labelKey) }}</span>
        <kbd v-if="item.kbd" class="nav-kbd" :aria-label="`shortcut: ${item.kbd}`">{{ item.kbd }}</kbd>
      </router-link>
    </nav>

    <!-- Bottom rail: language + profile. Hidden when collapsed (workshop trade-off:
         users expand the sidebar to access these; keeps the 64px collapsed mode clean). -->
    <div class="sidebar-foot">
      <LanguageSwitcher />
      <ProfileMenu
        @show-profile-details="$emit('show-profile-details')"
        @show-tasks="$emit('show-tasks')"
      />
    </div>
  </aside>
</template>

<script>
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'
import { useSidebar } from '../composables/useSidebar'
import LanguageSwitcher from './LanguageSwitcher.vue'
import ProfileMenu from './ProfileMenu.vue'

// Heroicons-style 24x24 stroke icons inlined as strings. currentColor lets the
// nav active state flow through without per-icon color overrides.
const icon = (paths) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`

export default {
  name: 'Sidebar',
  components: { LanguageSwitcher, ProfileMenu },
  emits: ['show-profile-details', 'show-tasks'],
  setup() {
    const { t } = useI18n()
    const { collapsed, toggle } = useSidebar()

    // Linear-style "G then X" hints — visual only for now (no key handler wired up).
    // The kbd badges hide automatically in collapsed mode via CSS.
    const navItems = computed(() => [
      {
        to: '/',
        labelKey: 'nav.overview',
        kbd: 'G D',
        icon: icon('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
      },
      {
        to: '/inventory',
        labelKey: 'nav.inventory',
        kbd: 'G I',
        icon: icon('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>'),
      },
      {
        to: '/orders',
        labelKey: 'nav.orders',
        kbd: 'G O',
        icon: icon('<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
      },
      {
        to: '/spending',
        labelKey: 'nav.finance',
        kbd: 'G F',
        icon: icon('<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'),
      },
      {
        to: '/demand',
        labelKey: 'nav.demandForecast',
        kbd: 'G M',
        icon: icon('<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'),
      },
      {
        to: '/restocking',
        labelKey: 'nav.restocking',
        kbd: 'G R',
        icon: icon('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>'),
      },
      {
        to: '/reports',
        labelKey: 'nav.reports',
        kbd: 'G P',
        icon: icon('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>'),
      },
    ])

    return { t, navItems, collapsed, toggle }
  },
}
</script>

<style scoped>
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  width: var(--sidebar-w);
  background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 16px 12px 12px;
  z-index: 50;
  transition: width var(--t-med) var(--ease);
  overflow: hidden;
}

.sidebar.is-collapsed {
  width: var(--sidebar-w-collapsed);
  padding-left: 8px;
  padding-right: 8px;
}

/* --- Brand row --- */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px 16px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;
  position: relative;
}
.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--accent), var(--accent-strong));
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.4) inset, 0 1px 2px rgba(15, 23, 42, 0.12);
}
.brand-text {
  min-width: 0;
  flex: 1;
  transition: opacity var(--t-fast) var(--ease);
}
.brand-name {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.brand-sub {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar.is-collapsed .brand {
  justify-content: center;
  padding: 4px 0 16px;
}
.sidebar.is-collapsed .brand-text { display: none; }

/* --- Collapse toggle button --- */
.collapse-btn {
  position: absolute;
  top: 50%;
  right: -2px;
  transform: translateY(-50%);
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  color: var(--muted);
  cursor: pointer;
  transition: background var(--t-fast) var(--ease), color var(--t-fast) var(--ease), border-color var(--t-fast) var(--ease);
  padding: 0;
}
.collapse-btn svg {
  transition: transform var(--t-med) var(--ease);
}
.collapse-btn:hover {
  background: var(--accent-soft);
  color: var(--accent-strong);
  border-color: var(--accent-soft);
}
.sidebar.is-collapsed .collapse-btn {
  position: static;
  transform: none;
  margin: 0 auto;
}

/* --- Nav --- */
.nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  color: var(--muted);
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 500;
  transition: background var(--t-fast) var(--ease), color var(--t-fast) var(--ease);
  position: relative;
}
.nav-item:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.nav-item.is-active {
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-weight: 600;
}
.nav-item.is-active::before {
  content: "";
  position: absolute;
  left: -12px;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--accent-strong);
}
.sidebar.is-collapsed .nav-item.is-active::before {
  left: -8px;
}

.nav-icon {
  display: inline-flex;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  align-items: center;
  justify-content: center;
}

.nav-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-kbd {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 5px;
  background: var(--surface-2);
  color: var(--muted-2);
  border: 1px solid var(--border);
  border-radius: 4px;
  letter-spacing: 0.04em;
  opacity: 0;
  transition: opacity var(--t-fast) var(--ease);
}
.nav-item:hover .nav-kbd,
.nav-item.is-active .nav-kbd {
  opacity: 1;
}
.nav-item.is-active .nav-kbd {
  background: white;
  color: var(--accent-strong);
  border-color: var(--accent-soft);
}

/* Collapsed nav: icons-only, labels and kbd hidden */
.sidebar.is-collapsed .nav-item {
  justify-content: center;
  padding: 0;
  width: 40px;
  margin: 0 auto;
}
.sidebar.is-collapsed .nav-label,
.sidebar.is-collapsed .nav-kbd {
  display: none;
}

/* --- Bottom rail --- */
.sidebar-foot {
  border-top: 1px solid var(--border);
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: opacity var(--t-fast) var(--ease);
}
.sidebar.is-collapsed .sidebar-foot {
  opacity: 0;
  pointer-events: none;
  height: 0;
  overflow: hidden;
  padding: 0;
  border: none;
}
</style>
