import { summarize } from "../stats"

const from = new Date("2026-12-01T00:00:00Z")
const to = new Date("2026-12-03T12:00:00Z")
const row = (o: any) => ({ source: "chatgpt", visitor_key: "v1", landing_path: "/", cart_id: null, order_id: null, order_total: null, currency_code: null, created_at: "2026-12-02T10:00:00Z", ...o })

describe("summarize", () => {
  it("counts visits, unique visitors, carts and orders, with revenue per currency", () => {
    const s = summarize([
      row({}),
      row({ visitor_key: "v2", landing_path: "/termek/a", cart_id: "c1", order_id: "o1", order_total: "1500.5", currency_code: "HUF" }),
      row({ visitor_key: "v2", landing_path: "/termek/a", cart_id: "c1", order_id: "o1", order_total: "1500.5", currency_code: "HUF", created_at: "2026-12-03T08:00:00Z" }),
      row({ source: "perplexity", visitor_key: "v3", landing_path: "/termek/a" }),
    ], from, to)
    expect(s.totals).toEqual({ visits: 4, visitors: 3, carts: 1, orders: 1, revenue: { huf: 1500.5 } })
    expect(s.by_source.map((x) => [x.source, x.visits, x.orders])).toEqual([["chatgpt", 3, 1], ["perplexity", 1, 0]])
    expect(s.by_source[0].label).toBe("ChatGPT")
    expect(s.top_pages[0]).toEqual({ path: "/termek/a", visits: 3, orders: 1 })
    expect(s.by_day.map((d) => [d.date, d.visits])).toEqual([["2026-12-01", 0], ["2026-12-02", 3], ["2026-12-03", 1]])
  })

  it("returns an empty report without rows", () => {
    const s = summarize([], from, to)
    expect(s.totals.visits).toBe(0)
    expect(s.by_day).toHaveLength(3)
  })
})
