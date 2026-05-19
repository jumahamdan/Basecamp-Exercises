# Bugs Found — Day 1 Workshop Walkthrough

Static analysis of the inventory-management app conducted on 2026-05-19, cross-referenced against live backend behavior at `http://localhost:8001`. Bugs are grouped by severity. File references use `client/src/` and `server/` relative to this workshop folder.

Verification methodology:
- Read every view (`Dashboard`, `Inventory`, `Orders`, `Spending`, `Demand`, `Backlog`, `Reports`), the `api.js` client, `useFilters.js` composable, `FilterBar.vue`, `App.vue`, and backend (`main.py`, `mock_data.py`).
- Cross-checked frontend field names against live backend JSON responses with `curl`.
- Confirmed silent-failure cases (e.g., case-sensitive filter) with concrete HTTP probes.

---

## CRITICAL — broken functionality the user will hit

### C1. `PurchaseOrderModal` referenced but never imported
**Where:** `client/src/views/Dashboard.vue:289-295` (template), `:310-313` (components registration)
**Symptom:** Clicking **Create PO** / **View PO** in the Inventory Shortages table on the Dashboard does nothing (Vue logs `Failed to resolve component: PurchaseOrderModal` in the console).
**Root cause:** The template renders `<PurchaseOrderModal>` and the `setup()` exposes `openPOModal`/`viewPO`/`handlePOCreated`, but the component is never imported (only `ProductDetailModal` and `BacklogDetailModal` are imported at line 305-306) and not registered in the `components: {}` block.
**Fix:** Either create `client/src/components/PurchaseOrderModal.vue` and wire it up, or remove the dead PO buttons + modal block.

### C2. Backlog field name mismatch — `purchase_order_id` vs `has_purchase_order`
**Where:** `client/src/views/Dashboard.vue:213` checks `!item.purchase_order_id` to toggle the **Create PO** / **View PO** button. Backend at `server/main.py:178` sets `item_dict["has_purchase_order"] = has_po` (a boolean).
**Symptom:** Every backlog row always shows **Create PO**, even when the underlying `purchase_orders.json` already has a matching record.
**Root cause:** Frontend reads a non-existent field. The Pydantic model `BacklogItem` (`main.py:93-102`) declares `has_purchase_order: Optional[bool]`, never `purchase_order_id`.
**Fix:** Change `client/src/views/Dashboard.vue:213` to `v-if="!item.has_purchase_order"`. Same field is set in `handlePOCreated` at `:669-670` — also wrong.

### C3. `total_backlog_items` ignores every filter
**Where:** `server/main.py:200` — `total_backlog_items = len(backlog_items)`.
**Symptom:** The Dashboard's "Total Backlog Items" KPI stays at 4 regardless of warehouse, category, status, or month filter.
**Evidence:** Both `?warehouse=Tokyo` and `?warehouse=tokyo` return `total_backlog_items: 4` even though the latter returns zero inventory/orders.
**Fix:** Apply the same filtering logic to backlog items, or remove the metric from `/api/dashboard/summary` since `backlog_items.json` has no warehouse/category field to join on (would also require adding those fields to the JSON).

### C4. Ghost endpoints — `/api/tasks` and `/api/purchase-orders/*` return 404
**Where:** Called from `client/src/api.js:78-104`; not declared in `server/main.py`.
**Symptom:** On every page load, `App.vue:91` calls `api.getTasks()`, which 404s. The error is swallowed by a bare `console.error` (`App.vue:93`). The Tasks modal silently falls back to mock tasks only.
**Fix:** Implement `GET/POST/DELETE/PATCH /api/tasks` and `POST/GET /api/purchase-orders`, OR remove the calls from the client.

### C5. i18n broken on Reports tab and entire Backlog page
**Where:** `client/src/App.vue:26` (`Reports` hardcoded), and `client/src/views/Backlog.vue:4-77` (every label hardcoded English).
**Symptom:** When the LanguageSwitcher switches to 日本語, the Reports nav link stays in English, and the entire Backlog page stays in English while every other page translates.
**Fix:** Add `nav.reports` and `backlog.*` keys to `client/src/locales/en.js` and `ja.js`, then replace hardcoded strings with `t('...')` calls.

---

## HIGH — silent failures and data correctness

### H1. Warehouse filter is case-sensitive; category/status are not
**Where:** `server/main.py:39` (`item.get('warehouse') == warehouse`) vs `:42` and `:45` which use `.lower() == .lower()`.
**Symptom:** A request like `?warehouse=tokyo` (lowercase) silently returns zeroes; `?warehouse=Tokyo` returns the real data. The frontend happens to send the correct case from the dropdown options (`FilterBar.vue:28-30`), so this bug doesn't surface in normal use — but any API consumer or data change can trigger it.
**Fix:** Normalize warehouse comparison to `.lower()` for consistency with the other two filters.

### H2. `filter_by_month` silently returns unfiltered data on unknown quarter
**Where:** `server/main.py:17-31`. If `month` starts with `Q` but isn't in `QUARTER_MAP`, control falls past both branches and returns the original `items` at line 31.
**Symptom:** A typo like `Q5-2025` returns *all* months' data without warning — the most dangerous kind of silent failure.
**Fix:** Either raise `HTTPException(400, "Unknown quarter")` or return an empty list. Don't silently degrade.

### H3. Hardcoded "KPIs" on the Dashboard
**Where:** `client/src/views/Dashboard.vue:18, 62` (literal `4.2`, `2.8` in template), `:340-341` (refs initialized once, never updated):
```js
const ordersData = ref({ fulfilled: 187, goal: 200 })
const fillRate = ref(96.8)
```
**Symptom:** Four of the five top KPIs (Inventory Turnover, Avg Processing Time, Orders Fulfilled, Order Fill Rate) **never change** when filters are applied. Only "Revenue YTD" actually reflects the data.
**Fix:** Compute each KPI from the loaded data (`allOrders.value`, `inventoryItems.value`) in a `computed` property.

### H4. Backlog "Shortage" badge missing `Math.abs`
**Where:** `client/src/views/Backlog.vue:62` — `{{ item.quantity_needed - item.quantity_available }} units short`. Compare to the equivalent code in `Dashboard.vue:198` which correctly uses `Math.abs(...)`.
**Symptom:** If `quantity_available > quantity_needed` for any item, the badge shows a negative number (e.g., "-15 units short").
**Fix:** Wrap the subtraction in `Math.abs()`. Better: only show the badge when the value is positive.

### H5. Unvalidated date parsing — "Jan 1, 1970" for nulls, RangeError for invalid strings
**Where:** Several files don't guard `new Date(x)`:
- `client/src/views/Orders.vue:146-153` — `formatDate` has no `isNaN` check.
- `client/src/views/Spending.vue:235, 273, 396-409` — `recentTransactions`, `filteredOrders`, `formatDateShort` all call `.toISOString()` or `.getMonth()` without validating.
- `Dashboard.vue:635-641` does guard with `if (!dateString) return '-'` — proves the pattern is known to the team.
**Symptom:** A null or empty `order_date`/`actual_delivery` renders as `"Jan 1, 1970"`. An invalid string like `"--"` throws `RangeError: Invalid time value` from `.toISOString()`, breaking the entire computed property.
**Fix:** Adopt one helper:
```js
const safeDate = (s) => { const d = new Date(s); return isNaN(d.getTime()) ? null : d }
```
and short-circuit when it returns `null`. The pattern is already called out as a "Don't" in `client/CLAUDE.md`.

### H6. Demand "increasing" trend shows **`++`** sign
**Where:** `client/src/views/Demand.vue:23` — template has `+{{ getChangePercent(item) }}%` (hardcoded `+`), but `getChangePercent` (line 173-176) already prepends `+` for positive values.
**Symptom:** Increasing items render as `"++15.5%"`. The decreasing and stable cards use the same helper without the hardcoded `+`, so they format correctly — visual inconsistency makes the bug obvious side-by-side.
**Fix:** Remove the literal `+` from the template at line 23 — `getChangePercent` already handles sign.

### H7. Division-by-zero in `getChangePercent`
**Where:** `client/src/views/Demand.vue:173-175` — `(forecast.forecasted_demand - forecast.current_demand) / forecast.current_demand`. No guard for `current_demand === 0`.
**Symptom:** A new product with zero current demand renders `NaN%` or `Infinity%`.
**Fix:** Return `"N/A"` or `"+∞"` when `current_demand` is 0. Already done in `Reports.vue:306-308` (`getGrowthRate`) — copy that pattern.

---

## MEDIUM — code quality and UX

### M1. Inventory search ignores SKU
**Where:** `client/src/views/Inventory.vue:138-139` — only `item.name.toLowerCase()` is matched.
**Symptom:** Typing `"PCB-001"` returns no results even though the SKU is right there in the table.
**Fix:** Match against `item.name` OR `item.sku` (both lowercased).

### M2. `v-for` with index as key in items dropdown
**Where:** `client/src/views/Orders.vue:57` — `<div v-for="(item, idx) in order.items" :key="idx">`.
**Symptom:** Reordering or filtering can cause Vue to reuse DOM rows incorrectly (`client/CLAUDE.md` explicitly calls this out as a "Don't"). `Reports.vue:28, 51, 82` has the same anti-pattern.
**Fix:** Use `:key="item.sku"` (or `${order.id}-${item.sku}` if items can repeat within an order).

### M3. Spending Y-axis labels are hardcoded
**Where:** `client/src/views/Spending.vue:83-88` — labels `$25K`, `$20K`, `$15K`, `$10K`, `$5K`, `$0` baked into the template. `getBarHeight` (`:386-389`) also uses a fixed `maxValue = 25000`.
**Symptom:** Any month whose total spending exceeds $25K overflows the chart visually; under $5K the chart wastes vertical space.
**Fix:** Compute `maxValue` from `monthlySpending.value` (round up to nearest 5K) and generate the axis labels from that.

### M4. Reports.vue is from a different planet
**Where:** `client/src/views/Reports.vue` — Options API (line 130), direct `axios` import bypassing `api.js` (`:128, 156, 162`), `var` everywhere, `:key="index"` everywhere, console.log left in production (`:145, 150, 155, 161, 167, 172, 176, 215, 243, 256`), bespoke `formatNumber` reimplementing `Number.toLocaleString()` (`:214-240`), N² loop recomputing chart-wide max inside `getBarHeight` per bar (`:255-271`), not wired into the shared `useFilters` composable so the four filter dropdowns on the page do nothing on this view.
**Symptom:** Code style inconsistent with the rest of the project; filters on the page silently don't work on Reports; performance scales quadratically with month count.
**Fix:** Rewrite to match the Composition API + `api.js` + `useFilters()` pattern used everywhere else.

### M5. Spending "transaction detail" uses `alert()`
**Where:** `client/src/views/Spending.vue:451-453` — `handleTransactionClick` calls `alert()` to "show" the transaction.
**Symptom:** Stuck-in-2003 UX. Every other detail view in the app uses a Vue modal.
**Fix:** Use the existing `CostDetailModal` pattern, or build a `TransactionDetailModal`.

### M6. Dashboard Fill Rate progress bar can exceed 100%
**Where:** `client/src/views/Dashboard.vue:43` — `style="{ width: (fillRate / 95 * 100) + '%' }"` with no `Math.min`. Revenue's progress bar at `:54` correctly uses `Math.min`.
**Symptom:** If `fillRate > 95`, the inner bar overflows its container (clipped by `overflow: hidden`, but only because of `.kpi-progress-bar { overflow: hidden }`). Visually fine on Chrome; brittle.
**Fix:** Cap with `Math.min((fillRate / 95 * 100), 100)`.

### M7. Inventory "Location" column translates through warehouse helper
**Where:** `client/src/views/Inventory.vue:65` — `translateWarehouse(item.location)`. Backend exposes both `warehouse` ("San Francisco") and `location` ("Warehouse A-12"); only the former is in the translator map.
**Symptom:** Japanese locale keeps shelf locations like "Warehouse A-12" in English while everything else translates.
**Fix:** Add location strings to the translation map, or display `item.warehouse` instead and rename the column header.

### M8. Spending `formatDate` (vs `formatDateShort`) is dead code
**Where:** `client/src/views/Spending.vue:396-401` is exported (`:480`) but no template binding uses it.
**Fix:** Delete it.

---

## LOW — nitpicks worth noting

- **`Spending.vue:374-376`** — `watch([selectedPeriod], () => {})` with an empty body and a comment saying "Data will automatically update via computed properties." If true, the watch is dead code. Delete the watch.
- **`Backlog.vue:71`** — `:class="['badge', item.priority]"`. If data ever capitalizes priority to `"High"`, the CSS class becomes `badge High` which won't match `.badge.high` styles. Lowercase via `item.priority.toLowerCase()` or normalize in the JSON.
- **`Orders.vue` status cards (`:14-26`)** — counts are computed off `orders.value`, which is already filtered by the status dropdown. Selecting "Shipped" makes the Delivered/Processing/Backordered cards show 0. Likely confusing for users who expect those cards to represent overall counts.

---

## Reproducing the most impactful bugs by hand

| Bug | How to see it |
|---|---|
| C2 (PO field mismatch) | Open Dashboard. Every row in Inventory Shortages shows **Create PO**, never **View PO**, even though `purchase_orders.json` already has entries for backlog item ids 1 and 2. |
| C3 (backlog ignores filters) | Open Dashboard. Set Time Period = January 2025. The KPI grid changes — but the Inventory Shortages table count never changes. Also visible via `curl 'http://localhost:8001/api/dashboard/summary?warehouse=Tokyo'` vs `?warehouse=London` — `total_backlog_items: 4` in both. |
| C4 (ghost endpoints) | Open browser DevTools → Network tab → reload. Look for **/api/tasks** returning **404**. |
| C5 (i18n gaps) | Click the Japanese flag in the LanguageSwitcher. The "Reports" tab stays in English; the entire Backlog page stays in English. |
| H1 (case-sensitive warehouse) | `curl 'http://localhost:8001/api/inventory?warehouse=tokyo'` returns `[]`; `?warehouse=Tokyo` returns items. |
| H3 (hardcoded KPIs) | Open Dashboard. Apply any filter combination. Inventory Turnover stays 4.2, Avg Processing Time stays 2.8, Orders Fulfilled stays 187, Fill Rate stays 96.8%. |
| H6 (double-plus) | Open Demand page. Every item in the "Increasing Demand" card shows `++15.0%` (double plus). |

---

## Suggested order of operations for the workshop

1. **C2 + C5** — small, localized edits that demonstrate Claude's editing precision.
2. **C3 + H1** — backend changes; good opportunity to invoke the `backend-api-test` skill.
3. **H3 + M4** — larger refactors; good test of subagent delegation (`vue-expert` per `CLAUDE.md`).
4. **C1 + C4** — feature additions (build the missing modal, build the missing endpoints).

The Expert Challenge in WORKSHOP.md may map onto one of these — check before duplicating work.
