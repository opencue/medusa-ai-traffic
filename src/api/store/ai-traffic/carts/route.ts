import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { AI_TRAFFIC_MODULE } from "../../../../modules/ai-traffic"
import { InputError, parseCartLink } from "../../../../lib/input"
import { linkCart } from "../../../../lib/record"

/** POST /store/ai-traffic/carts — credit a new cart to the visitor's last AI visit. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  let input
  try {
    input = parseCartLink(req.body)
  } catch (error) {
    if (error instanceof InputError) return res.status(400).json({ message: error.message })
    throw error
  }
  res.json(await linkCart(req.scope.resolve(AI_TRAFFIC_MODULE), input))
}
