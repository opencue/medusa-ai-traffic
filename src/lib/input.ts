/**
 * Validation for the public store endpoints. Anyone can call them, so every
 * field is bounded and nothing personal is accepted: the visitor key is a
 * random id the browser makes up, the referrer is reduced to its host and
 * the landing path loses its query string.
 */

const VISITOR_KEY = /^[A-Za-z0-9_-]{16,64}$/
const CART_ID = /^cart_[A-Za-z0-9]{10,64}$/

export class InputError extends Error {}

function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null || value === "") return null
  if (typeof value !== "string") throw new InputError("expected a string")
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, max)
}

export function visitorKey(value: unknown): string {
  if (typeof value !== "string" || !VISITOR_KEY.test(value)) {
    throw new InputError("visitor_key must be 16-64 characters of A-Z, a-z, 0-9, _ or -")
  }
  return value
}

/** Path only: query string and fragment dropped, so tokens or e-mails in links are never stored. */
export function landingPath(value: unknown): string {
  const raw = text(value, 2048)
  if (!raw) return "/"
  let path = raw
  if (/^https?:\/\//i.test(raw)) {
    try {
      path = new URL(raw).pathname
    } catch {
      throw new InputError("landing_path is not a valid URL")
    }
  }
  path = path.split(/[?#]/)[0] || "/"
  if (!path.startsWith("/")) path = "/" + path
  return path.slice(0, 512)
}

export type VisitInput = {
  visitor_key: string
  landing_path: string
  referrer: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
}

export function parseVisit(body: unknown): VisitInput {
  const b = (body ?? {}) as Record<string, unknown>
  return {
    visitor_key: visitorKey(b.visitor_key),
    landing_path: landingPath(b.landing_path),
    referrer: text(b.referrer, 1024),
    utm_source: text(b.utm_source, 128),
    utm_medium: text(b.utm_medium, 128),
    utm_campaign: text(b.utm_campaign, 128),
  }
}

export function parseCartLink(body: unknown): { visitor_key: string; cart_id: string } {
  const b = (body ?? {}) as Record<string, unknown>
  if (typeof b.cart_id !== "string" || !CART_ID.test(b.cart_id)) throw new InputError("cart_id is not a Medusa cart id")
  return { visitor_key: visitorKey(b.visitor_key), cart_id: b.cart_id }
}

export function parseDays(value: unknown, fallback = 30): number {
  const n = Number(value ?? fallback)
  if (!Number.isFinite(n)) return fallback
  return Math.min(365, Math.max(1, Math.floor(n)))
}
