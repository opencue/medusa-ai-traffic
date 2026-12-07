/**
 * Which AI assistant sent a visitor.
 *
 * Assistants mark outbound links in two ways: a `utm_source` query parameter
 * (ChatGPT adds `utm_source=chatgpt.com`, Perplexity `utm_source=perplexity`)
 * and the HTTP referrer of the chat page. Either one is enough.
 */

export type AiSource = {
  /** Stable key stored in the database. */
  key: string
  /** Display name. */
  label: string
  /** Referrer hosts (exact or parent domain). */
  hosts: string[]
  /** Lower-case utm_source values, besides the hosts themselves. */
  utm: string[]
}

export const AI_SOURCES: AiSource[] = [
  { key: "chatgpt", label: "ChatGPT", hosts: ["chatgpt.com", "chat.openai.com", "openai.com"], utm: ["chatgpt", "openai"] },
  { key: "perplexity", label: "Perplexity", hosts: ["perplexity.ai"], utm: ["perplexity"] },
  { key: "claude", label: "Claude", hosts: ["claude.ai"], utm: ["claude", "anthropic"] },
  { key: "gemini", label: "Gemini", hosts: ["gemini.google.com", "bard.google.com"], utm: ["gemini", "bard"] },
  { key: "copilot", label: "Microsoft Copilot", hosts: ["copilot.microsoft.com", "copilot.cloud.microsoft", "edgeservices.bing.com"], utm: ["copilot", "bing-copilot"] },
  { key: "deepseek", label: "DeepSeek", hosts: ["chat.deepseek.com", "deepseek.com"], utm: ["deepseek"] },
  { key: "grok", label: "Grok", hosts: ["grok.com", "x.ai"], utm: ["grok"] },
  { key: "meta-ai", label: "Meta AI", hosts: ["meta.ai"], utm: ["meta.ai", "metaai"] },
  { key: "mistral", label: "Mistral Le Chat", hosts: ["chat.mistral.ai"], utm: ["mistral", "lechat"] },
  { key: "you", label: "You.com", hosts: ["you.com"], utm: ["you.com"] },
  { key: "phind", label: "Phind", hosts: ["phind.com"], utm: ["phind"] },
]

const BY_KEY = new Map(AI_SOURCES.map((s) => [s.key, s]))

export function sourceLabel(key: string): string {
  return BY_KEY.get(key)?.label ?? key
}

function hostMatches(host: string, candidate: string): boolean {
  return host === candidate || host.endsWith("." + candidate)
}

/** Lower-case host of a URL, or null when it is not an http(s) URL. */
export function referrerHost(referrer: string | null | undefined): string | null {
  if (!referrer) return null
  try {
    const url = new URL(referrer)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    return url.hostname.toLowerCase().replace(/\.$/, "") || null
  } catch {
    return null
  }
}

/**
 * Classify a landing. Returns the source key, or null when neither the
 * utm_source nor the referrer points at a known AI assistant.
 */
export function classifyAiSource(input: { utm_source?: string | null; referrer?: string | null }): string | null {
  const utm = (input.utm_source ?? "").trim().toLowerCase()
  if (utm) {
    const utmHost = utm.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "")
    for (const s of AI_SOURCES) {
      if (s.utm.includes(utm) || s.hosts.some((h) => hostMatches(utmHost, h))) return s.key
    }
  }
  const host = referrerHost(input.referrer)
  if (host) {
    for (const s of AI_SOURCES) {
      if (s.hosts.some((h) => hostMatches(host, h))) return s.key
    }
  }
  return null
}
