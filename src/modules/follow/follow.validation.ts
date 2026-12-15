import * as z from "zod"
import { generalRules } from "../../common/utilities/generalRules.js"
export const idSchema = {
    params: z.object({
        id: generalRules.id
    })
}