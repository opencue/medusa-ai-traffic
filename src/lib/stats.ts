import { sourceLabel } from "./sources"

export type VisitRow = {
  source: string
  visitor_key: string
  landing_path: string
  cart_id: string | null
  order_id: string | null
  order_total: number | string | null
  currency_code: string | null
  created_at: Date | string
}

export type SourceStats = {
  source: string
  label: string
  visits: number
  visitors: number
  carts: number
  orders: number
  revenue: Record<string, number>
}

export type AiTrafficStats = {
  from: string
  to: string
  totals: { visits: number; visitors: number; carts: number; orders: number; revenue: Record<string, number> }
  by_source: SourceStats[]
  by_day: { date: string; visits: number; orders: number }[]
  top_pages: { path: string; visits: number; orders: number }[]
}

function day(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10)
}

function addRevenue(target: Record<string, number>, row: VisitRow) {
  if (!row.order_id || row.order_total === null || row.order_total === undefined) return
  const amount = Number(row.order_total)
  if (!Number.isFinite(amount)) return
  const currency = (row.currency_code || "?").toLowerCase()
  target[currency] = Math.round(((target[currency] ?? 0) + amount) * 100) / 100
}

/**
 * Aggregate visit rows into the admin report. An order counts once even if
 * several visits of the same visitor point at it.
 */
export function summarize(rows: VisitRow[], from: Date, to: Date, topPages = 10): AiTrafficStats {
  const visitors = new Set<string>()
  const carts = new Set<string>()
  const orders = new Map<string, VisitRow>()
  const sources = new Map<string, { visits: number; visitors: Set<string>; carts: Set<string>; orders: Map<string, VisitRow> }>()
  const days = new Map<string, { visits: number; orders: Set<string> }>()
  const pages = new Map<string, { visits: number; orders: Set<string> }>()

  for (let d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())); d <= to; d = new Date(d.getTime() + 86400000)) {
    days.set(day(d), { visits: 0, orders: new Set() })
  }

  for (const row of rows) {
    visitors.add(row.visitor_key)
    if (row.cart_id) carts.add(row.cart_id)
    if (row.order_id && !orders.has(row.order_id)) orders.set(row.order_id, row)

    let s = sources.get(row.source)
    if (!s) sources.set(row.source, (s = { visits: 0, visitors: new Set(), carts: new Set(), orders: new Map() }))
    s.visits++
    s.visitors.add(row.visitor_key)
    if (row.cart_id) s.carts.add(row.cart_id)
    if (row.order_id && !s.orders.has(row.order_id)) s.orders.set(row.order_id, row)

    const key = day(row.created_at)
    let d = days.get(key)
    if (!d) days.set(key, (d = { visits: 0, orders: new Set() }))
    d.visits++
    if (row.order_id) d.orders.add(row.order_id)

    let p = pages.get(row.landing_path)
    if (!p) pages.set(row.landing_path, (p = { visits: 0, orders: new Set() }))
    p.visits++
    if (row.order_id) p.orders.add(row.order_id)
  }

  const revenue: Record<string, number> = {}
  for (const row of orders.values()) addRevenue(revenue, row)

  const by_source: SourceStats[] = [...sources.entries()]
    .map(([source, s]) => {
      const r: Record<string, number> = {}
      for (const row of s.orders.values()) addRevenue(r, row)
      return { source, label: sourceLabel(source), visits: s.visits, visitors: s.visitors.size, carts: s.carts.size, orders: s.orders.size, revenue: r }
    })
    .sort((a, b) => b.visits - a.visits || a.source.localeCompare(b.source))

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    totals: { visits: rows.length, visitors: visitors.size, carts: carts.size, orders: orders.size, revenue },
    by_source,
    by_day: [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, d]) => ({ date, visits: d.visits, orders: d.orders.size })),
    top_pages: [...pages.entries()]
      .map(([path, p]) => ({ path, visits: p.visits, orders: p.orders.size }))
      .sort((a, b) => b.visits - a.visits || a.path.localeCompare(b.path))
      .slice(0, topPages),
  }
}
