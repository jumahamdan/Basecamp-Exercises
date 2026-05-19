<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="bootstrapLoading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="bootstrapError" class="error">{{ bootstrapError }}</div>
    <div v-else>
      <!-- Budget control + summary -->
      <div class="card budget-card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.budget.title') }}</h3>
          <div class="budget-value">{{ formatCurrency(budget, selectedCurrency) }}</div>
        </div>
        <div class="card-body">
          <input
            class="budget-slider"
            type="range"
            :min="sliderMin"
            :max="sliderMax"
            :step="sliderStep"
            v-model.number="budget"
            :aria-label="t('restocking.budget.title')"
          />
          <div class="slider-axis">
            <span>{{ formatCurrencyCompact(sliderMin) }}</span>
            <span>{{ formatCurrencyCompact(sliderMax / 2) }}</span>
            <span>{{ formatCurrencyCompact(sliderMax) }}</span>
          </div>
        </div>
      </div>

      <!-- Summary stats -->
      <div class="stats-grid">
        <div class="stat-card success">
          <div class="stat-label">{{ t('restocking.stats.totalCost') }}</div>
          <div class="stat-value">{{ formatCurrency(summary.total_spent, selectedCurrency) }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('restocking.stats.budgetRemaining') }}</div>
          <div class="stat-value">{{ formatCurrency(summary.budget_remaining, selectedCurrency) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('restocking.stats.itemsRecommended') }}</div>
          <div class="stat-value">{{ summary.items_recommended }}</div>
        </div>
        <div class="stat-card warning" v-if="summary.items_excluded > 0">
          <div class="stat-label">{{ t('restocking.stats.itemsExcluded') }}</div>
          <div class="stat-value">{{ summary.items_excluded }}</div>
        </div>
      </div>

      <!-- Error banner: surfaced when a slider-driven reload fails so stale data is never silently shown as fresh -->
      <div v-if="recsError" class="recs-error-banner" role="alert">
        <strong>{{ t('restocking.error.refreshFailed') }}</strong>
        <span class="recs-error-detail">{{ recsError }}</span>
      </div>

      <!-- Recommendations table -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">
            {{ t('restocking.recommendations.title') }} ({{ recommendations.length }})
          </h3>
          <span v-if="recsLoading" class="recs-loading">{{ t('common.loading') }}</span>
        </div>
        <div v-if="recommendations.length === 0 && !recsLoading" class="no-recs">
          <p>{{ t('restocking.recommendations.empty') }}</p>
        </div>
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('restocking.table.sku') }}</th>
                <th>{{ t('restocking.table.name') }}</th>
                <th>{{ t('restocking.table.category') }}</th>
                <th>{{ t('restocking.table.warehouse') }}</th>
                <th class="num">{{ t('restocking.table.gap') }}</th>
                <th class="num">{{ t('restocking.table.unitCost') }}</th>
                <th class="num">{{ t('restocking.table.quantity') }}</th>
                <th class="num">{{ t('restocking.table.subtotal') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in recommendations" :key="r.sku">
                <td><strong>{{ r.sku }}</strong></td>
                <td>{{ r.name }}</td>
                <td>{{ r.category }}</td>
                <td>{{ r.warehouse }}</td>
                <td class="num">
                  <span class="gap-pill" :class="gapSeverity(r)">+{{ r.demand_gap }}</span>
                </td>
                <td class="num">{{ formatCurrency(r.unit_cost, selectedCurrency) }}</td>
                <td class="num"><strong>{{ r.recommended_quantity }}</strong></td>
                <td class="num"><strong>{{ formatCurrency(r.estimated_cost, selectedCurrency) }}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Exclusions banner -->
      <div v-if="exclusions.length > 0" class="exclusions-banner">
        <strong>{{ t('restocking.exclusions.title', { count: exclusions.length }) }}</strong>
        <ul>
          <li v-for="ex in exclusions" :key="ex.sku">
            <code>{{ ex.sku }}</code> — {{ ex.reason }}
          </li>
        </ul>
      </div>

      <!-- Place Order section -->
      <div class="card place-order-card">
        <div class="place-order-row">
          <div class="place-order-label">
            <div class="po-eyebrow">{{ t('restocking.placeOrder.totalLabel') }}</div>
            <div class="po-total">{{ formatCurrency(summary.total_spent, selectedCurrency) }}</div>
            <div class="po-sub">
              {{ summary.items_recommended }}
              {{ t('restocking.placeOrder.itemsCount') }}
            </div>
          </div>
          <button
            class="place-order-btn"
            :disabled="recommendations.length === 0 || submitting"
            @click="handlePlaceOrder"
          >
            <span v-if="submitting">{{ t('restocking.placeOrder.submitting') }}</span>
            <span v-else>{{ t('restocking.placeOrder.button') }}</span>
          </button>
        </div>

        <!-- success / error banner -->
        <div v-if="lastOrder" class="success-banner">
          <div>
            <strong>{{ t('restocking.placeOrder.successTitle') }}</strong>
            <div class="success-meta">
              {{ lastOrder.order_number }} ·
              {{ formatCurrency(lastOrder.total_value, selectedCurrency) }} ·
              {{ t('restocking.placeOrder.expectedDelivery') }}:
              {{ formatDate(lastOrder.expected_delivery) }}
            </div>
          </div>
          <router-link to="/orders" class="view-orders-link">
            {{ t('restocking.placeOrder.viewInOrders') }} →
          </router-link>
        </div>
        <div v-if="submitError" class="error-banner">{{ submitError }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, watch } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../utils/currency'

export default {
  name: 'Restocking',
  setup() {
    const { t, currentCurrency } = useI18n()

    // Bootstrap state — single "high budget" call to learn the upper bound
    const bootstrapLoading = ref(true)
    const bootstrapError = ref(null)
    const sliderMin = ref(0)
    const sliderMax = ref(50000) // sensible default until bootstrap returns
    const sliderStep = 500

    // Live state driven by slider
    const budget = ref(25000)
    const recsLoading = ref(false)
    const summary = ref({
      budget: 0,
      total_spent: 0,
      budget_remaining: 0,
      items_recommended: 0,
      items_excluded: 0,
    })
    const recommendations = ref([])
    const exclusions = ref([])
    const recsError = ref(null)

    // Submit state
    const submitting = ref(false)
    const submitError = ref(null)
    const lastOrder = ref(null)

    // ---- helpers ----

    // Currency-compact formatter for slider axis labels (e.g. "$25K")
    const formatCurrencyCompact = (value) => {
      if (value >= 1000) return `$${Math.round(value / 1000)}K`
      return `$${value}`
    }

    // Color-code the "demand gap" pill by severity
    const gapSeverity = (rec) => {
      const ratio = rec.demand_gap / Math.max(rec.current_demand, 1)
      if (ratio >= 0.3) return 'severity-high'
      if (ratio >= 0.05) return 'severity-medium'
      return 'severity-low'
    }

    const formatDate = (iso) => {
      if (!iso) return '-'
      const d = new Date(iso)
      if (isNaN(d.getTime())) return iso
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }

    // ---- data loading ----

    // One-time bootstrap to learn the "fully-funded" cost.
    // Sets slider max = ceil(fullyFunded × 1.5 / 1000) × 1000.
    const bootstrap = async () => {
      try {
        bootstrapLoading.value = true
        bootstrapError.value = null
        const data = await api.getRestockRecommendations(9_999_999)
        const fullyFunded = data.total_spent || 10000
        const max = Math.max(5000, Math.ceil((fullyFunded * 1.5) / 1000) * 1000)
        sliderMax.value = max
        // Start at midpoint
        budget.value = Math.round(max / 2 / sliderStep) * sliderStep
        // Seed initial recommendations
        await loadRecommendations()
      } catch (err) {
        bootstrapError.value = 'Failed to initialize restocking tool: ' + err.message
        console.error(err)
      } finally {
        bootstrapLoading.value = false
      }
    }

    const loadRecommendations = async () => {
      try {
        recsLoading.value = true
        recsError.value = null
        const data = await api.getRestockRecommendations(budget.value)
        summary.value = {
          budget: data.budget,
          total_spent: data.total_spent,
          budget_remaining: data.budget_remaining,
          items_recommended: data.items_recommended,
          items_excluded: data.items_excluded,
        }
        recommendations.value = data.recommendations
        exclusions.value = data.exclusions
      } catch (err) {
        // Surface the error to the user instead of silently keeping stale recommendations.
        // Stale data with no warning is the worst outcome — user thinks numbers are fresh.
        recsError.value = err?.response?.data?.detail || err.message || 'Failed to refresh recommendations'
        console.error('Failed to load recommendations:', err)
      } finally {
        recsLoading.value = false
      }
    }

    // Debounce slider drag — 250ms feels responsive but stops API spam
    let debounceTimer = null
    watch(budget, () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(loadRecommendations, 250)
    })

    // ---- submit ----

    const handlePlaceOrder = async () => {
      if (recommendations.value.length === 0) return
      try {
        submitting.value = true
        submitError.value = null
        const payload = {
          items: recommendations.value.map(r => ({
            sku: r.sku,
            quantity: r.recommended_quantity,
          })),
          customer: 'Internal Restock',
        }
        const newOrder = await api.submitRestockOrder(payload)
        lastOrder.value = newOrder
      } catch (err) {
        submitError.value = err?.response?.data?.detail || err.message || 'Submit failed'
        console.error(err)
      } finally {
        submitting.value = false
      }
    }

    onMounted(bootstrap)

    return {
      t,
      selectedCurrency: currentCurrency,
      bootstrapLoading,
      bootstrapError,
      sliderMin,
      sliderMax,
      sliderStep,
      budget,
      recsLoading,
      recsError,
      summary,
      recommendations,
      exclusions,
      submitting,
      submitError,
      lastOrder,
      gapSeverity,
      formatCurrency,
      formatCurrencyCompact,
      formatDate,
      handlePlaceOrder,
    }
  },
}
</script>

<style scoped>
.page-header { margin-bottom: 1.5rem; }
.page-header h2 { margin-bottom: 0.25rem; }
.page-header p { color: #64748b; font-size: 0.875rem; margin: 0; }

.loading, .error {
  padding: 2rem;
  text-align: center;
  color: #64748b;
}
.error { color: #ef4444; }

/* Budget card */
.budget-card { margin-bottom: 1.5rem; }
.budget-card .card-header {
  display: flex; justify-content: space-between; align-items: baseline;
  padding: 1rem 1.5rem; border-bottom: 1px solid #e2e8f0;
}
.budget-card .card-title { margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; }
.budget-value {
  font-size: 1.75rem; font-weight: 700; color: #0f172a;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}
.budget-card .card-body { padding: 1.5rem 2rem 1.25rem; }

/* Custom slider styling */
.budget-slider {
  width: 100%;
  appearance: none;
  -webkit-appearance: none;
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}
.budget-slider::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  width: 22px; height: 22px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: grab;
  border: 3px solid white;
  box-shadow: 0 2px 6px rgba(59,130,246,0.4);
  transition: transform 0.15s ease;
}
.budget-slider::-webkit-slider-thumb:hover { transform: scale(1.1); }
.budget-slider::-webkit-slider-thumb:active { cursor: grabbing; transform: scale(1.05); }
.budget-slider::-moz-range-thumb {
  width: 22px; height: 22px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: grab;
  border: 3px solid white;
  box-shadow: 0 2px 6px rgba(59,130,246,0.4);
}
.slider-axis {
  display: flex; justify-content: space-between;
  font-size: 0.75rem; color: #94a3b8;
  margin-top: 0.6rem;
  font-variant-numeric: tabular-nums;
}

/* Stats grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.stat-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 1rem 1.25rem;
  border-left: 4px solid #64748b;
}
.stat-card.success { border-left-color: #10b981; }
.stat-card.info    { border-left-color: #3b82f6; }
.stat-card.warning { border-left-color: #f59e0b; }
.stat-label {
  font-size: 0.75rem; font-weight: 600; color: #64748b;
  text-transform: uppercase; letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
}
.stat-value {
  font-size: 1.5rem; font-weight: 700; color: #0f172a;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

/* Recommendations table */
.card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  margin-bottom: 1.5rem;
}
.card-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}
.card-title { font-size: 1rem; font-weight: 600; color: #0f172a; margin: 0; }
.recs-loading {
  font-size: 0.8rem;
  color: #94a3b8;
  font-style: italic;
}
.table-container { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td {
  text-align: left; padding: 0.7rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.875rem;
}
th {
  background: #f8fafc;
  color: #64748b; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.05em;
  font-size: 0.72rem;
  border-bottom: 1px solid #e2e8f0;
}
td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
.no-recs {
  padding: 2rem;
  text-align: center;
  color: #64748b;
}

.gap-pill {
  display: inline-block;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.gap-pill.severity-high   { background: #fee2e2; color: #b91c1c; }
.gap-pill.severity-medium { background: #fef3c7; color: #92400e; }
.gap-pill.severity-low    { background: #dbeafe; color: #1e40af; }

/* Exclusions */
.exclusions-banner {
  background: #fef9c3;
  border: 1px solid #fde68a;
  border-radius: 10px;
  padding: 0.9rem 1.25rem;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  color: #713f12;
}
.exclusions-banner ul { margin: 0.5rem 0 0; padding-left: 1.25rem; }
.exclusions-banner code {
  background: rgba(0,0,0,0.05);
  padding: 0 0.3rem;
  border-radius: 4px;
  font-size: 0.85em;
}

/* Place Order */
.place-order-card { padding: 1.25rem 1.5rem; }
.place-order-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
}
.po-eyebrow {
  font-size: 0.72rem; font-weight: 600; color: #64748b;
  text-transform: uppercase; letter-spacing: 0.08em;
  margin-bottom: 0.25rem;
}
.po-total {
  font-size: 1.75rem; font-weight: 700; color: #0f172a;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}
.po-sub { font-size: 0.85rem; color: #64748b; margin-top: 0.15rem; }
.place-order-btn {
  padding: 0.75rem 1.5rem;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}
.place-order-btn:hover:not(:disabled) { background: #2563eb; transform: translateY(-1px); }
.place-order-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.success-banner {
  margin-top: 1.25rem;
  padding: 1rem 1.25rem;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  border-radius: 10px;
  color: #065f46;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
.success-meta { font-size: 0.85rem; margin-top: 0.2rem; }
.view-orders-link {
  color: #047857; font-weight: 600; text-decoration: none; white-space: nowrap;
}
.view-orders-link:hover { text-decoration: underline; }

.error-banner {
  margin-top: 1.25rem;
  padding: 0.9rem 1.25rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 10px;
  color: #991b1b;
  font-size: 0.875rem;
}

.recs-error-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 1.25rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 10px;
  color: #991b1b;
  margin-bottom: 1.25rem;
  font-size: 0.875rem;
}

.recs-error-detail {
  color: #b91c1c;
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 0.82rem;
}
</style>
