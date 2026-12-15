import { Router } from "express";
import multerCloud from "../../common/middleware/multer.cloud";
import PS from "./post.service";
import { StoreEnum } from "../../common/enum/multer.enum";
import { authentication } from "../../common/middleware/authentication";
import { SuccessResponse } from "../../common/middleware/successResponse";
import * as PV from "./post.validation";
import { Validation } from "../../common/middleware/validation.js";
import commentRouter from "../comments/comment.controller.js";

const postRouter = Router()

postRouter.use("/:postId/comments", commentRouter)

postRouter.post("/",authentication,multerCloud({}).array("attachments",5),Validation(PV.createPostSchema),PS.createPost, SuccessResponse);
postRouter.patch("/update/:postId",authentication,multerCloud({}).array("attachments",5),Validation(PV.updatePostSchema),PS.updatePost, SuccessResponse);
postRouter.get("/",authentication,PS.getPosts, SuccessResponse);
postRouter.delete("/delete/:postId",Validation(PV.deletePostSchema),authentication,PS.deletePost, SuccessResponse);

postRouter.post("/uploadMany",multerCloud({}).array("attachments"),PS.uploadManyFiles);
postRouter.patch("/:postId",authentication,Validation(PV.likePostSchema),PS.likePost, SuccessResponse);

export default postRouter