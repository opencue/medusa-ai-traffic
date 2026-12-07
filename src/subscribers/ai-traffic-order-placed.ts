import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AI_TRAFFIC_MODULE } from "../modules/ai-traffic"
import { attributeOrder } from "../lib/record"

/** Credit a placed order to the AI visits whose cart it came from. */
export default async function aiTrafficOrderPlaced({ event, container }: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "total", "currency_code", "cart.id"],
      filters: { id: event.data.id },
    })
    const order: any = data[0]
    if (!order?.cart?.id) return
    const total = order.total === null || order.total === undefined ? null : Number(order.total)
    await attributeOrder(container.resolve(AI_TRAFFIC_MODULE), {
      id: order.id,
      cart_id: order.cart.id,
      total: Number.isFinite(total) ? total : null,
      currency_code: order.currency_code ?? null,
    })
  } catch (error) {
    // Attribution is reporting only; it must never break order placement.
    logger.warn(`ai-traffic: could not attribute order ${event.data.id}: ${(error as Error).message}`)
  }
}

export const config: SubscriberConfig = { event: "order.placed" }
