import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { AI_TRAFFIC_MODULE } from "../../../../modules/ai-traffic"
import { parseDays } from "../../../../lib/input"
import { summarize } from "../../../../lib/stats"

const PAGE = 5000

/** GET /admin/ai-traffic/stats?days=30 — visits, carts, orders and revenue per AI source. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const days = parseDays(req.query.days)
  const to = new Date()
  const from = new Date(to.getTime() - days * 86400000)
  const service: any = req.scope.resolve(AI_TRAFFIC_MODULE)
  const rows: any[] = []
  for (let skip = 0; ; skip += PAGE) {
    const page = await service.listAiVisits(
      { created_at: { $gte: from } },
      { skip, take: PAGE, order: { created_at: "ASC" }, select: ["source", "visitor_key", "landing_path", "cart_id", "order_id", "order_total", "currency_code", "created_at"] }
    )
    rows.push(...page)
    if (page.length < PAGE) break
  }
  res.json({ days, ...summarize(rows, from, to) })
}
