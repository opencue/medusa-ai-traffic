import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { AI_TRAFFIC_MODULE } from "../../../../modules/ai-traffic"
import { InputError, parseVisit } from "../../../../lib/input"
import { recordVisit } from "../../../../lib/record"

/** POST /store/ai-traffic/visits — the storefront reports a landing; non-AI landings are ignored. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  let input
  try {
    input = parseVisit(req.body)
  } catch (error) {
    if (error instanceof InputError) return res.status(400).json({ message: error.message })
    throw error
  }
  const result = await recordVisit(req.scope.resolve(AI_TRAFFIC_MODULE), input)
  res.status(result.tracked ? 201 : 200).json(result)
}
