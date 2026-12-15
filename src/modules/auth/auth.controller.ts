import { Router } from "express";
import AS from "./auth.service";
import { Validation } from "../../common/middleware/validation";
import * as AV from "./auth.validation.js";
import { SuccessResponse } from "../../common/middleware/successResponse";
import { StoreEnum } from "../../common/enum/multer.enum";
import multerCloud from "../../common/middleware/multer.cloud";
import { authentication } from "../../common/middleware/authentication";

 const authRouter = Router()

authRouter.post("/signUp",Validation(AV.signUpSchema), AS.signUp, SuccessResponse)
authRouter.post("/signup/gmail", AS.signUpWithGmail, SuccessResponse)
authRouter.post("/signIn",Validation(AV.signinSchema), AS.signIn, SuccessResponse);
authRouter.post("/refresh-token",Validation(AV.refreshTokenSchema), AS.refreshToken, SuccessResponse);
authRouter.patch("/forget-password",Validation(AV.forgetPasswordSchema),AS.forgetPassword, SuccessResponse);
authRouter.patch("/reset-password",Validation(AV.resetPasswordSchema),AS.resetPassword, SuccessResponse);
authRouter.patch("/confirmEmail",Validation(AV.confirmEmailSchema),AS.confirmEmail, SuccessResponse);
authRouter.patch("/resendOTP",Validation(AV.reSendOTPSchema),AS.resendOtp, SuccessResponse);
authRouter.post("/upload",authentication,multerCloud({store_type:StoreEnum.memory}).single("attachment"),AS.uploadProfileImage,SuccessResponse);


 export default authRouter