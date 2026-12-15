import { NextFunction, Request, Response } from "express";
import { CloudinaryService } from "../../common/service/vercel.service";
import postModel, { IPost } from "../../DB/models/post.model";
import { AppError } from "../../common/utilities/globalErrorHandeling";
import { PostRepository } from "../../DB/repositories/post.repository";
import { UserRepository } from "../../DB/repositories/user.repository";
import { redisService } from "../../common/service/redis.service";
import { HydratedDocument, Types } from "mongoose";
import { randomUUID } from 'node:crypto';
import { UploadApiResponse } from "cloudinary";
import notificationService from "../../common/service/notification.service";
import { allowEnum, AvilabilityEnum, OnModelEnum } from "../../common/enum/post.enum.js";
import { CommentRepository } from "../../DB/repositories/comment.repository";
import { PostAvailability } from "../../common/utilities/post.availability";
import path from "node:path";
import { IComment } from "../../DB/models/comment.model.js";

class CommentService {
  private readonly cloudinaryService = CloudinaryService;
  private readonly _postRepo = new PostRepository();
  private readonly _userRepo = new UserRepository();
  private readonly _commentRepo = new CommentRepository();

  constructor() {}

      createComment = async(req:Request,res: Response, next:NextFunction)=>{

       const{content, tags, onModel}= req.body;
       const {postId, commentId} = req.params as {postId: string, commentId?: string} ;

       let doc:HydratedDocument<IComment | IPost> | null = null

       if(onModel === OnModelEnum.Comment && commentId){  // create reply

        console.log({onModel, postId});
        

       const Comment = await this._commentRepo.findOne({
        filter: {
        _id: new Types.ObjectId(commentId),
        refId: new Types.ObjectId(postId),
      },
    options:{
      populate:[
        {path: "refId",
         match: {
         _id: new Types.ObjectId(postId),
         $or:[... PostAvailability(req)],
         allowComment: allowEnum.allow
         }
        }
      ]
    }})

          if (!Comment?.refId) {
        throw new AppError("Comment not found or invalid post",404)
      }

       doc = Comment 
    }
    else if(onModel === OnModelEnum.post && !commentId){

          const post = await this._postRepo.findOne({filter: {
        _id: postId,
         $or:[... PostAvailability(req)],
         allowComment: allowEnum.allow

      }})

      if (!post) {
        throw new AppError("Post not found exist",404)
      }

      doc = post

       } else{
        throw new AppError("Invalid onModel or commentId",400)
       }

      //  const postExist = await this._postRepo.findOne({filter: {
      //   _id: postId,
      //    $or:[... PostAvailability(req)],
      //    allowComment: allowEnum.allow

      // }})

      // if (!postExist) {
      //   throw new AppError("Post not found exist",404)
      // }

       let fcmTokens: string[] = []
       let mentions: Types.ObjectId[] = []

       if(tags?.length){
        const users = await this._userRepo.find({
          filter:{
            _id:{$in: tags}
          }
        })

        if(users.length !== tags.length){
          throw new AppError("some of the users are not exist",404)

        }

        for (const user of users) {
          if(user._id.toString() === req.user._id.toString()){
            throw new AppError("You can not tag yourself", 403)
          }
         const tokens = await redisService.getFCMs(user._id)
         fcmTokens.push(...tokens)
         mentions.push(user._id)
        }

       }

       let attachments: string[] = []
       const folderId = randomUUID()
       if(Array.isArray(req.files)&& req.files.length){
       const uploads = await this.cloudinaryService.uploadManyFiles(req.files, {folder:`users/${req.user._id}/posts/${doc?.folderId}/comments/${folderId}`})
       attachments = uploads.map(u=> u.secure_url)
      };


       const comment = await this._commentRepo.create({ 
        data:{
          content,
          tags:mentions,
          createdBy:req.user._id,
          folderId,
          attachments,
          refId: doc?._id!,
          onModel

        }
       })

       if(!comment){
        await this.cloudinaryService.deleteMany(attachments)
        throw new AppError("create post failed")
       } 

       if(fcmTokens.length){
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data:{
            title:`${req.user.fName} taged you in a comment`,
            body:`You have a new tag`
          }
        })
       }
 

        res.locals.response = {
            statusCode:201,
            message:"Comment created successfully",
            data: comment
        };
        next()
    }

      updateComment = async(req:Request,res: Response, next:NextFunction)=>{

       const{content, tags, removeTags, removeFiles}= req.body;

       const {commentId} = req.params;

       const Comment = await this._commentRepo.findOne(
        {filter:
           {_id:commentId, createdBy: req.user._id}
          });
        
       const post = await this._postRepo.findOne(
        {filter:
           {_id:Comment?.refId}
          });
        
          const updatedTags = new Set(Comment?.tags?.map(id=> id.toString()))

          if(!Comment) throw new AppError("Post not found or you are not the owner of the post")
            if (removeFiles?.length) {
  const allExist = removeFiles.every((file: string) => Comment.attachments.includes(file));
  if (!allExist) throw new AppError("some of files are not exist", 400);

  await CloudinaryService.deleteMany(removeFiles);

  Comment.attachments = Comment.attachments.filter(
    (file: string) => !removeFiles.includes(file)
  );

}

       let attachments: string[] = []

       if(Array.isArray(req.files)&& req.files.length){
       const uploads = await this.cloudinaryService.uploadManyFiles(req.files, {folder:`users/${req.user._id}/posts/${post?._id}/comments/${Comment.folderId}`})
       attachments = uploads.map(u=> u.secure_url)
      };

        if(!Comment){
        await this.cloudinaryService.deleteMany(attachments)
        throw new AppError("Update comment failed")
       } 




       let fcmTokens: string[] = []
      //  let mentions: Types.ObjectId[] = []

       if(tags?.length){
        const users = await this._userRepo.find({
          filter:{
            _id:{$in: tags}
          }
        })

        if(users.length !== tags.length){
          throw new AppError("some of the users are not exist",404)

        }

        for (const user of users) {
          if(user._id.toString() === req.user._id.toString()){
            throw new AppError("You can not tag yourself", 403)
          }
         updatedTags.add(user._id.toString())

         const tokens = await redisService.getFCMs(user._id)
         fcmTokens.push(...tokens)
        }

            removeTags.forEach((element:string) => {
            updatedTags.delete(element)
            
          });

       }

       Comment.tags =[...updatedTags].map((id)=> Types.ObjectId.createFromHexString(id))



      if(content !== undefined){
        Comment.content = content
        
      }

       if(fcmTokens.length){
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data:{
            title:`${req.user.fName} taged you in a comment`,
            body:`You have a new tag`
          }
        })
       }

       await Comment.save()
 

        res.locals.response = {
            statusCode:200,
            message:"Comment updated successfully",
            data: Comment
        };
        next()
    }

    getSingleComment = async(req:Request,res: Response, next:NextFunction)=>{

      const {commentId} = req.params
        

       const comment = await this._commentRepo.findOne(
        {filter:
           {createdBy: req.user._id, _id: commentId}
          });
        
        res.locals.response = {
            statusCode:200,
            data: comment
        };
        next()
    }

    //•	Get Post Comments: Retrieve all comments belonging to a specific post.


      getComments = async(req:Request,res: Response, next:NextFunction)=>{

       const {postId} = req.params

       const post = await this._postRepo.findOne({filter:{_id: postId}})

       if (!post) {
        throw new AppError("No post found with this id", 404)
       }



        let docs = []

          if (postId) {
            const comments = await this._commentRepo.find({filter:{postId: postId}})

          docs.push({ comments})          
          }

        
        
        res.locals.response = {
            statusCode:200,
            data: docs
        };
        next()
    }

    deleteComment = async(req:Request,res: Response, next:NextFunction)=>{

      const {commentId} = req.params;

      const comment = await this._commentRepo.findOne({
        filter:{_id: commentId, createdBy: req.user._id}
      });

      if(!comment){
        throw new AppError("Comment not found or you are not the owner of this comment", )
      }

      if(comment.attachments?.length){
        await this.cloudinaryService.deleteMany(comment.attachments)
      }

      await this._commentRepo.deleteOne({filter:{_id: commentId}})


      res.locals.response = {
      message:"Comment deleted successfully",
      statusCode: 200,
    };
    next();

    };

    // create reply to comment

    //   createReplyComment = async(req:Request,res: Response, next:NextFunction)=>{

    //    const{content, tags, postId}= req.body;
    //    const {commentId} = req.params as {commentId: string};

    //    const Comment = await this._commentRepo.findOne({
    //     filter: {
    //     _id: new Types.ObjectId(commentId),
    //   },
    // options:{
    //   populate:[
    //     {path: "postId",
    //      match: {
    //      _id: postId,
    //      $or:[... PostAvailability(req)],
    //      allowComment: allowEnum.allow
    //      }
    //     }
    //   ]
    // }})



    //    let fcmTokens: string[] = []
    //    let mentions: Types.ObjectId[] = []

    //    if(tags?.length){
    //     const users = await this._userRepo.find({
    //       filter:{
    //         _id:{$in: tags}
    //       }
    //     })

    //     if(users.length !== tags.length){
    //       throw new AppError("some of the users are not exist",404)

    //     }

    //     for (const user of users) {
    //       if(user._id.toString() === req.user._id.toString()){
    //         throw new AppError("You can not tag yourself", 403)
    //       }
    //      const tokens = await redisService.getFCMs(user._id)
    //      fcmTokens.push(...tokens)
    //      mentions.push(user._id)
    //     }

    //    }

    //    let attachments: string[] = []
    //    const folderId = randomUUID()
    //    if(Array.isArray(req.files)&& req.files.length){
    //    const uploads = await this.cloudinaryService.uploadManyFiles(req.files, {folder:`users/${req.user._id}/posts/${(Comment.postId as any).folderId}/comments/${folderId}`})
    //    attachments = uploads.map(u=> u.secure_url)
    //   };


    //    const comment = await this._commentRepo.create({
    //     data:{
    //       content,
    //       tags:mentions,
    //       createdBy:req.user._id,
    //       folderId,
    //       attachments,
    //       postId: Comment.postId,
    //       commentId: Comment._id

    //     }
    //    })

    //    if(!comment){
    //     await this.cloudinaryService.deleteMany(attachments)
    //     throw new AppError("create post failed")
    //    } 

    //    if(fcmTokens.length){
    //     await notificationService.sendNotifications({
    //       tokens: fcmTokens,
    //       data:{
    //         title:`${req.user.fName} taged you in a comment`,
    //         body:`You have a new tag`
    //       }
    //     })
    //    }
 

    //     res.locals.response = {
    //         statusCode:201,
    //         message:"Reply created successfully",
    //         data: comment
    //     };
    //     next()
    // }

    




}

export default new CommentService();
