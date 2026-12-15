import * as z from "zod"
import { ProfileVisibility } from "../../common/enum/user.enum"

export const updateSettingsSchema ={
    body:z.strictObject({
        profileVisibility: z.enum(ProfileVisibility).optional(),
        showEmail:z.boolean().optional(),
        showPhone:z.boolean().optional(),
        showFollowers:z.boolean().optional(),
        allowFollowerRequest:z.boolean().optional(),
        emailNotifications:z.boolean().optional()
    })
}