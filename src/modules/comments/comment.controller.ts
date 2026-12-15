import { Router } from "express";
import multerCloud from "../../common/middleware/multer.cloud";
import CS from "./comment.service.js";
import { StoreEnum } from "../../common/enum/multer.enum";
import { authentication } from "../../common/middleware/authentication";
import { SuccessResponse } from "../../common/middleware/successResponse";
import * as CV from "./comment.validation";
import { Validation } from "../../common/middleware/validation.js";

const commentRouter = Router({mergeParams: true})

commentRouter.post("/",authentication,multerCloud({}).array("attachments",5),Validation(CV.createCommentSchema),CS.createComment, SuccessResponse);
commentRouter.patch("/update/:commentId",authentication,multerCloud({}).array("attachments",5),Validation(CV.updateCommentSchema),CS.updateComment, SuccessResponse);
commentRouter.get("/:commentId",authentication,CS.getSingleComment, SuccessResponse);
commentRouter.get("/postComments/:postId",Validation(CV.getPostCommentsSchema),authentication,CS.getComments, SuccessResponse);
commentRouter.delete("/delete/:commentId",Validation(CV.deleteCommentSchema),authentication,CS.deleteComment, SuccessResponse);

commentRouter.post("/:commentId/reply",authentication,multerCloud({}).array("attachments",5),Validation(CV.createCommentSchema),CS.createComment, SuccessResponse);

// commentRouter.post("/uploadMany",multerCloud({}).array("attachments"),PS.uploadManyFiles);

export default commentRouter