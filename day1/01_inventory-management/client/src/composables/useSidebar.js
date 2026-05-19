import { ref, watch } from 'vue'

// Singleton state shared across every component that imports useSidebar.
// Mirrors the pattern used by useFilters.js — module-scoped refs.
const STORAGE_KEY = 'catalyst-sidebar-collapsed'
const BREAKPOINT = 768

const collapsed = ref(false)
let initialized = false

function init() {
  if (initialized) return
  initialized = true

  // Restore from localStorage. If no stored preference, fall back to viewport-driven default.
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== null) {
      collapsed.value = stored === 'true'
    } else if (typeof window !== 'undefined') {
      collapsed.value = window.innerWidth < BREAKPOINT
    }
  } catch {
    // localStorage unavailable (private mode, etc.) — keep default.
  }

  // Persist on user-driven changes.
  watch(collapsed, (val) => {
    try { localStorage.setItem(STORAGE_KEY, String(val)) } catch { /* ignore */ }
  })

  // Auto-collapse when the viewport shrinks past the breakpoint.
  // We DON'T auto-expand on growth — the user's last explicit choice wins.
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia(`(max-width: ${BREAKPOINT - 1}px)`)
    const onChange = (e) => { if (e.matches) collapsed.value = true }
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    else if (mq.addListener) mq.addListener(onChange)  // older browsers
  }
}

export function useSidebar() {
  init()
  const toggle = () => { collapsed.value = !collapsed.value }
  return { collapsed, toggle }
}
