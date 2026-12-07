import { Module } from "@medusajs/framework/utils"
import AiTrafficModuleService from "./service"

export const AI_TRAFFIC_MODULE = "aiTraffic"

export default Module(AI_TRAFFIC_MODULE, {
  service: AiTrafficModuleService,
})
