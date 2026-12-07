import { MedusaService } from "@medusajs/framework/utils"
import AiVisit from "./models/ai-visit"

class AiTrafficModuleService extends MedusaService({ AiVisit }) {}

export default AiTrafficModuleService
