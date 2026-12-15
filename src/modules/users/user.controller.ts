import { Router } from "express";
import US  from "./user.service";
import { Validation } from "../../common/middleware/validation";
import { SuccessResponse } from "../../common/middleware/successResponse";
import { idSchema } from "../follow/follow.validation";
import { authentication } from "../../common/middleware/authentication";
import FS from "../follow/follow.service";
import { updateSettingsSchema } from "./user.validation";

 const userRouter = Router()

 userRouter.post("/signUp",
    // Validation(signUpSchema),
    //  US.signUp,
      SuccessResponse)
userRouter.post("/:id/follow",  authentication,Validation(idSchema), FS.follow, SuccessResponse )
userRouter.post("/:id/unfollow",authentication,Validation(idSchema), FS.unfollow, SuccessResponse )
userRouter.get("/settings", authentication, US.getSettings, SuccessResponse )
userRouter.patch("/settings", authentication, Validation(updateSettingsSchema) ,US.getSettings, SuccessResponse )



 export default userRouter