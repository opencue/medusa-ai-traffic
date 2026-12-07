import { attributeOrder, DEDUPE_MS, linkCart, recordVisit } from "../record"

function memoryStore() {
  const rows: any[] = []
  let n = 0
  const match = (row: any, f: Record<string, any>) =>
    Object.entries(f).every(([k, v]) => (v && typeof v === "object" && "$gte" in v ? row[k] >= v.$gte : row[k] === v))
  return {
    rows,
    async listAiVisits(f: Record<string, any>, c: any = {}) {
      let out = rows.filter((r) => match(r, f))
      if (c.order?.created_at === "DESC") out = out.sort((a, b) => b.created_at - a.created_at)
      return out.slice(0, c.take ?? out.length)
    },
    async createAiVisits(d: any) {
      const row = { id: "aivis_" + ++n, cart_id: null, order_id: null, created_at: now, ...d }
      rows.push(row)
      return row
    },
    async updateAiVisits(d: any) {
      for (const u of Array.isArray(d) ? d : [d]) Object.assign(rows.find((r) => r.id === u.id), u)
    },
  }
}

let now = new Date("2026-12-07T12:00:00Z")
const visit = (extra = {}) => ({ visitor_key: "k".repeat(20), landing_path: "/", referrer: null, utm_source: "chatgpt.com", utm_medium: null, utm_campaign: null, ...extra })

describe("recordVisit", () => {
  it("ignores non-AI landings", async () => {
    const store = memoryStore()
    expect(await recordVisit(store, visit({ utm_source: "facebook" }), now)).toEqual({ tracked: false })
    expect(store.rows).toHaveLength(0)
  })

  it("stores the referrer host only and dedupes reloads", async () => {
    const store = memoryStore()
    const first = await recordVisit(store, visit({ referrer: "https://chatgpt.com/c/private-chat" }), now)
    const again = await recordVisit(store, visit(), new Date(now.getTime() + DEDUPE_MS - 1000))
    expect(first).toMatchObject({ tracked: true, source: "chatgpt", duplicate: false })
    expect(again).toMatchObject({ visit_id: first.tracked && first.visit_id, duplicate: true })
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0].referrer_host).toBe("chatgpt.com")
  })
})

describe("cart and order attribution", () => {
  it("credits the order once, through the linked cart", async () => {
    const store = memoryStore()
    await recordVisit(store, visit(), now)
    expect(await linkCart(store, { visitor_key: "k".repeat(20), cart_id: "cart_1" }, now)).toEqual({ linked: true, source: "chatgpt" })
    const order = { id: "order_1", cart_id: "cart_1", total: 12000, currency_code: "huf" }
    expect(await attributeOrder(store, order, now)).toEqual({ attributed: 1 })
    expect(await attributeOrder(store, order, now)).toEqual({ attributed: 0 })
    expect(store.rows[0]).toMatchObject({ order_id: "order_1", order_total: 12000, currency_code: "huf" })
  })

  it("does not link carts for visitors without an AI visit", async () => {
    const store = memoryStore()
    expect(await linkCart(store, { visitor_key: "z".repeat(20), cart_id: "cart_2" }, now)).toEqual({ linked: false })
  })
})
