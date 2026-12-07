/**
 * Browser helper for @opencue/medusa-ai-traffic. No cookies: one random
 * visitor key in localStorage, sent only when the landing came from an AI
 * assistant (utm_source or referrer). Plain ES module, no dependencies.
 *
 *   import { trackAiLanding, linkAiCart } from "@opencue/medusa-ai-traffic/client"
 *   trackAiLanding({ backendUrl, publishableKey })
 *   // after the cart is created:
 *   linkAiCart({ backendUrl, publishableKey, cartId })
 */

const KEY = "medusa-ai-traffic"
const AI_HINT = /chatgpt|openai|perplexity|claude|anthropic|gemini|bard|copilot|deepseek|grok|x\.ai|meta\.ai|mistral|you\.com|phind/i

function storage() {
  try { return window.localStorage } catch { return null }
}

function state() {
  try { return JSON.parse(storage()?.getItem(KEY) || "null") || {} } catch { return {} }
}

function save(next) {
  try { storage()?.setItem(KEY, JSON.stringify(next)) } catch {}
}

function visitorKey() {
  const s = state()
  if (s.visitor && /^[A-Za-z0-9_-]{16,64}$/.test(s.visitor)) return s.visitor
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  const visitor = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  save({ ...s, visitor })
  return visitor
}

function post(backendUrl, publishableKey, path, body) {
  return fetch(backendUrl.replace(/\/$/, "") + path, {
    method: "POST",
    credentials: "omit",
    keepalive: true,
    headers: { "content-type": "application/json", "x-publishable-api-key": publishableKey },
    body: JSON.stringify(body),
  }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
}

/** Report this page load when it came from an AI assistant. Returns the server result, or null. */
export async function trackAiLanding({ backendUrl, publishableKey, url = location.href, referrer = document.referrer } = {}) {
  const params = new URL(url).searchParams
  const utm_source = params.get("utm_source") || ""
  let refHost = ""
  try { refHost = referrer ? new URL(referrer).hostname : "" } catch {}
  if (!AI_HINT.test(utm_source) && !AI_HINT.test(refHost)) return null
  const result = await post(backendUrl, publishableKey, "/store/ai-traffic/visits", {
    visitor_key: visitorKey(),
    landing_path: new URL(url).pathname,
    referrer: referrer || null,
    utm_source: utm_source || null,
    utm_medium: params.get("utm_medium"),
    utm_campaign: params.get("utm_campaign"),
  })
  if (result?.tracked) save({ ...state(), at: Date.now(), source: result.source })
  return result
}

/** Credit a cart to the last AI visit (within 30 days). Does nothing for other visitors. */
export async function linkAiCart({ backendUrl, publishableKey, cartId }) {
  const s = state()
  if (!s.at || Date.now() - s.at > 30 * 864e5 || !cartId || s.cart === cartId) return null
  const result = await post(backendUrl, publishableKey, "/store/ai-traffic/carts", { visitor_key: visitorKey(), cart_id: cartId })
  if (result?.linked) save({ ...state(), cart: cartId })
  return result
}
