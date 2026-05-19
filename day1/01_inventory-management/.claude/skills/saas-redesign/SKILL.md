---
name: saas-redesign
description: Redesign a Vue 3 application's UI into a modern SaaS-style interface with a vertical sidebar nav (replacing top nav), polished card layouts, consistent spacing tokens, and a professional product aesthetic. Use when the user asks to "redesign as SaaS", "convert to sidebar nav", "modernize the UI", "make this look like a real SaaS product", "polish the look-and-feel", or similar visual-modernization requests. Composes with ui-ux-pro-max for palette/font selection.
---

# SaaS Redesign — Vue 3

Use this skill when the user asks you to convert a Vue 3 dashboard or web app into a modern SaaS-style interface. It is **pattern-focused**, not recipe-focused — the implementation details adapt to the codebase, but the patterns and design tokens below are non-negotiable.

## When to use

Trigger on any of:
- "Redesign as SaaS" / "make this look like a SaaS product"
- "Convert to sidebar nav" / "vertical navigation"
- "Modernize the UI" / "polish the look-and-feel" / "make it look more professional"
- Explicit `Use the saas-redesign skill` invocation

## When NOT to use

- The app is already SaaS-styled with a left sidebar and modern card aesthetic — read the existing CSS first; if a coherent design system is in place, don't overwrite it.
- The user is asking for distinctive/creative aesthetic (glassmorphism, neumorphism, bento-grid, brutalism). Use `frontend-design` or `bencium-innovative-ux-designer` instead — this skill is intentionally conservative.
- The user is asking for a feature, not a redesign. Visual work shouldn't bury functional changes.

## Process (always in this order)

### 1. Inspect before designing

Read these files first — never start drawing pixels without grounding in the current shape:
- The app shell (`App.vue` or equivalent): current navigation pattern, layout structure, where the filter bar lives.
- One representative view (the busiest one): current card style, spacing scale, table treatment.
- Any global CSS (`src/styles/`, `:root` blocks in `App.vue`): existing tokens you must preserve or replace deliberately.
- Vue Router config (`main.js` / `router.js`): so you know which routes need nav links.
- i18n locales: every nav label you add needs translations in every locale already supported.

### 2. Get design intelligence from `ui-ux-pro-max`

**Before writing any CSS**, invoke the `ui-ux-pro-max` skill to select a coherent palette + font pairing + style direction tailored to the project.

- Pass it the **stack** (Vue 3 + Vite) and **project type** (dashboard / SaaS).
- Ask for a **conservative SaaS-typical style** unless the user explicitly wants distinction (minimalism, soft-shadow, or "stripe-like" / "linear-like" / "notion-like" are good defaults).
- Use its palette + font output for your CSS tokens. Do not invent your own.

This step prevents the most common AI-design failure mode: a "purple gradient hero with glowing borders" aesthetic that looks AI-generated. `ui-ux-pro-max` corrects for that.

### 3. Apply the SaaS layout patterns

Sections below cover sidebar, content shell, cards, typography, color, components. Adapt anatomy to fit `ui-ux-pro-max`'s palette, but don't deviate from the structural patterns.

### 4. Preserve functionality

Every router route still works. Every i18n key still resolves. Every API call still fires. No component logic changes — only visual layer (template structure + CSS). If you have to touch component logic to swap layouts, that's a sign you're doing too much.

### 5. Accessibility check before declaring done

- Keyboard tab order through sidebar → top bar → page content makes sense.
- Icon-only buttons (especially collapse toggle) have `aria-label` or visible text.
- Focus ring is visible on every interactive element (do not `outline: none` without replacement).
- Color contrast meets WCAG AA (4.5:1 for body text, 3:1 for large text and icon-only buttons).

## SaaS Layout Patterns

### Vertical sidebar navigation

- **Position**: `position: fixed; left: 0; top: 0; height: 100vh;`
- **Width**: 240px expanded, 64px collapsed (if collapsible). Smooth transition (~200ms).
- **Anatomy** (top-to-bottom):
  - Brand area (logo + product name) — top, ~64px tall.
  - Primary nav — vertical stack of items, each: icon (20-24px) + label, ~40-44px row height, 12-16px horizontal padding.
  - Spacer (`flex: 1`).
  - Secondary actions (collapse toggle, settings) — bottom-pinned.
  - User profile menu — very bottom, ~64px tall.
- **Active state**: subtle background tint matching the accent color at ~10% opacity, plus a 2-3px left border in the accent color. Avoid heavy bold/underline; SaaS apps use restraint here.
- **Hover state**: lighter background tint (~5% opacity).
- **Collapsed mode**: icons-only, labels hidden, tooltip on hover. Brand area shows only the logo mark.

### Main content shell

- **Layout**: `margin-left: 240px;` on the main container (or use CSS Grid).
- **Top bar**: sticky (`position: sticky; top: 0`), holds the page title + global filters + language switcher + any global actions. ~64-72px tall. Subtle bottom border, no shadow.
- **Page padding**: 32-40px (SaaS apps breathe more than dense dashboards).
- **Max content width**: 1400-1600px, centered. Anything wider feels unmoored.

### Cards & spacing

- **Card radius**: 12-16px (more pronounced than typical dashboards' 8-10px). Pick one and use it everywhere.
- **Card border**: 1px solid neutral. The shadow does the heavy lifting; the border is just there for crispness on white-on-white.
- **Card shadow**: subtle. `0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)`. Don't use heavy drop shadows; they read as "Material from 2018".
- **Card padding**: 24-32px. Same value across all cards in the app.
- **Section gap (between cards / sections)**: 32px.
- **Card title row**: `display: flex; justify-content: space-between; align-items: center` — title left, optional action right. Padding 20-24px both sides, 1px bottom border separating from body.

### Typography

- **Stack**: system font stack OR a curated single sans-serif chosen by `ui-ux-pro-max` (Inter, Geist, Plus Jakarta Sans, etc.).
- **Scale**: 32 / 24 / 18 / 16 / 14 / 12 px. Use sparingly — most copy is 14px.
- **Heading weight**: 600-700.
- **Body weight**: 400-450.
- **Letter spacing**: -0.02em on large headings (24px+), 0 on body, +0.05em uppercase on labels (12-13px).
- **Line height**: 1.4 for headings, 1.6 for body.
- **Tabular numerals on data**: `font-variant-numeric: tabular-nums` on any number column (KPIs, table cells, currency).

### Color

- **Background**: subtle off-white. `#f8fafc` or `#fafbfc` — never pure white at page level.
- **Surface (card)**: white or one shade lighter than background.
- **Border**: very light neutral (`#e2e8f0` or one step lighter from the accent's palette).
- **Body text**: dark slate, not pure black. `#0f172a` or similar.
- **Muted text**: mid-gray (`#64748b`).
- **Accent**: single color from `ui-ux-pro-max`'s palette. Use sparingly — primary buttons, active nav state, focus rings, key data points.
- **Status colors**: green (success), amber (warning), red (danger), blue (info). Pull exact hexes from `ui-ux-pro-max`'s palette.

### Components

- **Buttons**: 8-10px radius. Primary = accent fill, secondary = border-only, ghost = no border + hover fill. 12px vertical padding, 16-20px horizontal.
- **Inputs**: 8px radius, 1px border, 12-13px vertical padding. Focus ring = 3px accent at 10% opacity. Label above input, not floating.
- **Tables**: 12-14px row padding (SaaS apps give tables more space than dashboards). Header row in a tinted background, body alternates subtle row hover.
- **Modals**: backdrop blur (`backdrop-filter: blur(8px)`), 16-20px radius, max-width ~600px for most, centered. Don't slide-in from the side — center-fade is more SaaS.
- **Toasts / banners**: 8-10px radius, left-border accent for status, icon + message inline.

## CSS token block (copy this into the app's root style)

Generate the actual hex values from `ui-ux-pro-max`'s palette output. Below is the **shape**:

```css
:root {
  /* Background & surface */
  --bg: #f8fafc;          /* from ui-ux-pro-max palette */
  --surface: #ffffff;
  --surface-2: #f1f5f9;

  /* Text */
  --ink: #0f172a;
  --muted: #64748b;
  --muted-2: #94a3b8;

  /* Border */
  --border: #e2e8f0;
  --border-strong: #cbd5e1;

  /* Accent (single) */
  --accent: #3b82f6;       /* from ui-ux-pro-max */
  --accent-soft: #eff6ff;  /* accent @ ~10% */

  /* Status */
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
  --info: #3b82f6;

  /* Radius */
  --radius-sm: 8px;
  --radius: 12px;
  --radius-lg: 16px;

  /* Spacing scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  /* Sidebar */
  --sidebar-w: 240px;
  --sidebar-w-collapsed: 64px;
  --topbar-h: 64px;

  /* Shadow */
  --shadow-card: 0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02);
  --shadow-pop:  0 4px 12px rgba(15, 23, 42, 0.08);
}
```

## Vue 3 implementation order

When applying this skill to a Vue 3 codebase, follow this order to minimize risk of breaking functionality:

1. **Create `src/styles/tokens.css`** with the CSS variable block above. Import it from `main.js`.
2. **Create `src/components/Sidebar.vue`** — the new sidebar with all router-links currently in App.vue's top nav. Reuse the existing `t()` keys; don't introduce new i18n until structure works.
3. **Modify `App.vue`**:
   - Remove the top nav block.
   - Add the Sidebar component.
   - Wrap the content in a new shell layout (top bar + main area).
   - Move the FilterBar component into the top bar.
4. **Smoke-test in browser**: every route loads, every existing feature still works. **Do not skip this.** SaaS redesigns frequently break event handlers in modals, profile menus, or filter bars that depended on layout assumptions.
5. **Update view files** (Dashboard.vue, Inventory.vue, etc.) only for spacing and typography tokens. Do not restructure tables, charts, or component anatomy unless explicitly asked.
6. **Add Sidebar i18n strings** to every locale file already present (en.js, ja.js, etc.).
7. **Accessibility pass**: keyboard tab order, focus rings, aria-labels.

## Anti-patterns to avoid

- **Don't default to purple gradient + neon glow.** That's the most common AI-design tell. Use restraint; a SaaS product looks "professional", not "exciting".
- **Don't add a hero section.** SaaS app shells don't have heroes — they have functional top bars.
- **Don't use heavy drop shadows or 3D effects.** Modern SaaS is flat-with-subtle-elevation.
- **Don't use generic AI iconography** (rainbow gradients on Heroicons, multi-color emoji as icons). Use a consistent icon set (Heroicons outline, Lucide, Phosphor) in a single color.
- **Don't ignore the existing color system entirely.** If the app has a brand color (e.g., a specific blue), pass it to `ui-ux-pro-max` as a constraint so the new palette extends rather than replaces it.
- **Don't rewrite component logic.** The redesign is a visual layer; component behavior stays identical.

## Iteration patterns

### Collapsible sidebar (icons-only mode)

- Persist collapse state in localStorage so it survives reloads.
- Animate width transition with `transition: width 200ms ease`.
- When collapsed: hide labels (`v-show="!collapsed"` on label spans, or `width: 0; overflow: hidden` on a container).
- Show tooltips on icon hover in collapsed mode — native `title` attribute works fine for v1; a custom tooltip component for v2.
- Toggle button placement: top-right of sidebar (chevron pointing left/right) OR bottom-of-sidebar.
- On viewport < 768px, default to collapsed.

### Dark mode (if asked)

- Use CSS custom properties at the `:root` level + a `[data-theme="dark"]` override block.
- Don't invert colors; use a separately curated dark palette (`ui-ux-pro-max` will provide one).
- Test contrast in dark mode separately from light mode.

## Composition with other skills

| Skill | When to invoke | Why |
|---|---|---|
| `ui-ux-pro-max` | **Always**, before writing CSS | Provides palette, font pairing, style direction tailored to the project. The single most important compositional dependency. |
| `typography` (if available) | Silently during template edits | Auto-corrects typographic mistakes LLMs make (quote marks, dashes, spacing). |
| `frontend-design` | If user asks for distinctive aesthetic instead of SaaS-typical | This skill is conservative; `frontend-design` is creative. |
| `accesslint:audit` | After applying the redesign | Catches contrast/aria issues you missed. |

## Deliverable checklist

When applying this skill, confirm before declaring done:

- [ ] `ui-ux-pro-max` was invoked and its palette/fonts are in use.
- [ ] CSS tokens exist in a central location (tokens.css or App.vue `:root`).
- [ ] Sidebar component exists with all router-links from the prior top nav.
- [ ] Every route still loads in the browser.
- [ ] FilterBar (if present) moved into the new top bar.
- [ ] i18n keys added for any new nav labels in every supported locale.
- [ ] Card padding, radius, and shadow are consistent across all views.
- [ ] Keyboard tab order is sensible.
- [ ] No `outline: none` without a replacement focus ring.
- [ ] Color contrast meets WCAG AA.
- [ ] No purple-gradient-hero or AI-design tells.
