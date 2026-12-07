import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { AI_TRAFFIC_MODULE } from "../../../../modules/ai-traffic"

/** GET /admin/ai-traffic/visits?limit=50&offset=0&source=chatgpt — newest landings first. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50))
  const offset = Math.max(0, Number(req.query.offset) || 0)
  const filters: Record<string, unknown> = {}
  if (typeof req.query.source === "string" && /^[a-z0-9.-]{1,32}$/.test(req.query.source)) filters.source = req.query.source
  const service: any = req.scope.resolve(AI_TRAFFIC_MODULE)
  const [visits, count] = await service.listAndCountAiVisits(filters, {
    skip: offset,
    take: limit,
    order: { created_at: "DESC" },
    select: ["id", "source", "landing_path", "referrer_host", "utm_source", "utm_medium", "utm_campaign", "cart_id", "order_id", "order_total", "currency_code", "converted_at", "created_at"],
  })
  res.json({ visits, count, limit, offset })
}
