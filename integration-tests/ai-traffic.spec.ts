import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { AI_TRAFFIC_MODULE } from "../src/modules/ai-traffic"
import AiVisit from "../src/modules/ai-traffic/models/ai-visit"
import { attributeOrder, linkCart, recordVisit } from "../src/lib/record"
import { summarize } from "../src/lib/stats"

jest.setTimeout(60000)

const visit = (extra = {}) => ({
  visitor_key: "integration-key-0001",
  landing_path: "/termek/x",
  referrer: "https://chatgpt.com/c/123",
  utm_source: "chatgpt.com",
  utm_medium: null,
  utm_campaign: null,
  ...extra,
})

moduleIntegrationTestRunner<any>({
  moduleName: AI_TRAFFIC_MODULE,
  resolve: "./src/modules/ai-traffic",
  moduleModels: [AiVisit],
  testSuite: ({ service }) => {
    it("records, dedupes, links a cart, attributes an order and summarises from Postgres", async () => {
      const first = await recordVisit(service, visit())
      const again = await recordVisit(service, visit())
      expect(first).toMatchObject({ tracked: true, source: "chatgpt", duplicate: false })
      expect(again).toMatchObject({ duplicate: true })
      expect(await recordVisit(service, visit({ utm_source: "newsletter", referrer: null }))).toEqual({ tracked: false })

      expect(await linkCart(service, { visitor_key: "integration-key-0001", cart_id: "cart_01INTEGRATION0001" })).toEqual({ linked: true, source: "chatgpt" })
      expect(await attributeOrder(service, { id: "order_1", cart_id: "cart_01INTEGRATION0001", total: 15000, currency_code: "huf" })).toEqual({ attributed: 1 })
      expect(await attributeOrder(service, { id: "order_1", cart_id: "cart_01INTEGRATION0001", total: 15000, currency_code: "huf" })).toEqual({ attributed: 0 })

      const rows = await service.listAiVisits({}, { select: ["source", "visitor_key", "landing_path", "cart_id", "order_id", "order_total", "currency_code", "created_at"] })
      expect(rows).toHaveLength(1)
      expect(rows[0].referrer_host).toBeUndefined()
      const stats = summarize(rows, new Date(Date.now() - 86400000), new Date())
      expect(stats.totals).toEqual({ visits: 1, visitors: 1, carts: 1, orders: 1, revenue: { huf: 15000 } })
    })
  },
})
