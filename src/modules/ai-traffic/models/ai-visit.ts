import { model } from "@medusajs/framework/utils"

/**
 * One landing from an AI assistant. Holds no personal data: visitor_key is a
 * random id made up by the browser, landing_path has no query string and the
 * referrer is kept as its host only.
 */
export const AiVisit = model
  .define("ai_traffic_visit", {
    id: model.id({ prefix: "aivis" }).primaryKey(),
    source: model.text(),
    visitor_key: model.text(),
    landing_path: model.text(),
    referrer_host: model.text().nullable(),
    utm_source: model.text().nullable(),
    utm_medium: model.text().nullable(),
    utm_campaign: model.text().nullable(),
    cart_id: model.text().nullable(),
    order_id: model.text().nullable(),
    order_total: model.bigNumber().nullable(),
    currency_code: model.text().nullable(),
    converted_at: model.dateTime().nullable(),
  })
  .indexes([
    { on: ["source"] },
    { on: ["visitor_key"] },
    { on: ["cart_id"] },
    { on: ["order_id"] },
    { on: ["created_at"] },
  ])

export default AiVisit
