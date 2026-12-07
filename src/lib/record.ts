import { classifyAiSource, referrerHost } from "./sources"
import type { VisitInput } from "./input"

/** The parts of the generated module service this file uses. */
export type VisitStore = {
  listAiVisits(filters: Record<string, unknown>, config?: Record<string, unknown>): Promise<any[]>
  createAiVisits(data: Record<string, unknown>): Promise<any>
  updateAiVisits(data: Record<string, unknown> | Record<string, unknown>[]): Promise<any>
}

/** A reload or a second tab within this window is the same visit. */
export const DEDUPE_MS = 30 * 60 * 1000
/** A cart is credited to an AI visit made at most this long before. */
export const ATTRIBUTION_MS = 30 * 24 * 60 * 60 * 1000

export async function recordVisit(store: VisitStore, input: VisitInput, now = new Date()) {
  const source = classifyAiSource(input)
  if (!source) return { tracked: false as const }
  const [recent] = await store.listAiVisits(
    { visitor_key: input.visitor_key, source, created_at: { $gte: new Date(now.getTime() - DEDUPE_MS) } },
    { take: 1, order: { created_at: "DESC" } }
  )
  if (recent) return { tracked: true as const, visit_id: recent.id as string, source, duplicate: true }
  const visit = await store.createAiVisits({
    source,
    visitor_key: input.visitor_key,
    landing_path: input.landing_path,
    referrer_host: referrerHost(input.referrer),
    utm_source: input.utm_source,
    utm_medium: input.utm_medium,
    utm_campaign: input.utm_campaign,
  })
  return { tracked: true as const, visit_id: visit.id as string, source, duplicate: false }
}

/** Credit a cart to the visitor's latest AI visit that has not ordered yet. */
export async function linkCart(store: VisitStore, input: { visitor_key: string; cart_id: string }, now = new Date()) {
  const [visit] = await store.listAiVisits(
    { visitor_key: input.visitor_key, order_id: null, created_at: { $gte: new Date(now.getTime() - ATTRIBUTION_MS) } },
    { take: 1, order: { created_at: "DESC" } }
  )
  if (!visit) return { linked: false }
  if (visit.cart_id !== input.cart_id) await store.updateAiVisits({ id: visit.id, cart_id: input.cart_id })
  return { linked: true, source: visit.source as string }
}

export type PlacedOrder = { id: string; cart_id: string | null; total: number | null; currency_code: string | null }

/** Mark the visits that brought this order's cart. Safe to run twice for the same order. */
export async function attributeOrder(store: VisitStore, order: PlacedOrder, now = new Date()) {
  if (!order.cart_id) return { attributed: 0 }
  const visits = await store.listAiVisits({ cart_id: order.cart_id }, { take: 20 })
  const open = visits.filter((v) => !v.order_id)
  if (!open.length) return { attributed: 0 }
  await store.updateAiVisits(
    open.map((v) => ({
      id: v.id,
      order_id: order.id,
      order_total: order.total,
      currency_code: order.currency_code,
      converted_at: now,
    }))
  )
  return { attributed: open.length }
}
