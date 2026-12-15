import { NextFunction, Request, Response } from "express";
import { CloudinaryService } from "../../common/service/vercel.service";
import { AppError } from "../../common/utilities/globalErrorHandeling";
import { PostRepository } from "../../DB/repositories/post.repository";
import { UserRepository } from "../../DB/repositories/user.repository";
import { redisService } from "../../common/service/redis.service";
import { Types } from "mongoose";
import { randomUUID } from 'node:crypto';
import { UploadApiResponse } from "cloudinary";
import notificationService from "../../common/service/notification.service";
import { AvilabilityEnum } from "../../common/enum/post.enum";
import { CommentRepository } from "../../DB/repositories/comment.repository";
import { PostAvailability } from "../../common/utilities/post.availability";

class PostService {
  private readonly cloudinaryService = CloudinaryService;
  private readonly _postRepo = new PostRepository();
  private readonly _userRepo = new UserRepository();
  private readonly _commentRepo = new CommentRepository();

  constructor() {}

      createPost = async(req:Request,res: Response, next:NextFunction)=>{

       const{content, allowComment, availability, tags}= req.body;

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
       const uploads = await this.cloudinaryService.uploadManyFiles(req.files, {folder:`users/${req.user._id}/posts/${folderId}`})
       attachments = uploads.map(u=> u.secure_url)
      };


       const post = await this._postRepo.create({
        data:{
          content,
          allowComment,
          availability,
          tags:mentions,
          createdBy:req.user._id,
          folderId,
          attachments

        }
       })

       if(!post){
        await this.cloudinaryService.deleteMany(attachments)
        throw new AppError("create post failed")
       } 

       if(fcmTokens.length){
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data:{
            title:`${req.user.fName} taged you in a post`,
            body:`You have a new tag`
          }
        })
       }
 

        res.locals.response = {
            statusCode:201,
            message:"Post created successfully",
            data: post
        };
        next()
    }

      updatePost = async(req:Request,res: Response, next:NextFunction)=>{

       const{content, allowComment, availability, tags, removeTags, removeFiles}= req.body;

       const {postId} = req.params;

       const Post = await this._postRepo.findOne(
        {filter:
           {_id:postId, createdBy: req.user._id}
          });
        
          const updatedTags = new Set(Post?.tags?.map(id=> id.toString()))

          if(!Post) throw new AppError("Post not found or you are not the owner of the post")
            if (removeFiles?.length) {
  const allExist = removeFiles.every((file: string) => Post.attachments.includes(file));
  if (!allExist) throw new AppError("some of files are not exist", 400);

  await CloudinaryService.deleteMany(removeFiles);

  Post.attachments = Post.attachments.filter(
    (file: string) => !removeFiles.includes(file)
  );

}

       let attachments: string[] = []

       if(Array.isArray(req.files)&& req.files.length){
       const uploads = await this.cloudinaryService.uploadManyFiles(req.files, {folder:`users/${req.user._id}/posts/${Post.folderId}`})
       attachments = uploads.map(u=> u.secure_url)
      };

        if(!Post){
        await this.cloudinaryService.deleteMany(attachments)
        throw new AppError("create post failed")
       } 
          // if(removeFiles?.length){
          //   const validFiles = removeFiles.filter((file:string)=>{
          //     return !Post.attachments.includes(file)
          //   })
          //   if(!validFiles?.length) throw new AppError("some of files are not exist", 400)
          //   await this.cloudinaryService.deleteMany([... removeFiles])
          // Post.attachments = Post.attachments.filter((public_id)=>{
          //   return !removeFiles.include(public_id)
          // })


          // }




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

       Post.tags =[...updatedTags].map((id)=> Types.ObjectId.createFromHexString(id))



      if(availability !== undefined){
        Post.availability = availability
      }

      if(allowComment !== undefined){
        Post.allowComment = allowComment        
      }

      if(content !== undefined){
        Post.content = content
        
      }

       if(fcmTokens.length){
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data:{
            title:`${req.user.fName} taged you in a post`,
            body:`You have a new tag`
          }
        })
       }

       await Post.save()
 

        res.locals.response = {
            statusCode:200,
            message:"Post updated successfully",
            data: Post
        };
        next()
    }

    getPosts = async(req:Request,res: Response, next:NextFunction)=>{

        let{page = 1, limit = 2} = req.query as {page: string, limit: string}

      const {data, meta} = await this._postRepo.paginate(
        {search:
           {
            $or:[...PostAvailability(req)]
           },
 populate:[
              {
                path:"Comments",
                match:{
                  commentId:{$exists: false}
                }
              }
            ], 
            limit: Number(limit),
            page: Number(page)
          });

        

          // let docs = []

          // for (const post of posts) {
          //   const comments = await this._commentRepo.find({
          //     filter:{
          //       postId: post._id,
          //       commentId:{$exists: false}

          //     }
          //   })
          //   docs.push({...post.toObject(), comments})
          // }
        

 

        res.locals.response = {
            statusCode:200,
            data:{data, meta}
        };
        next()
    }

    deletePost = async(req:Request,res: Response, next:NextFunction)=>{

      const {postId} = req.params;

      const post = await this._postRepo.findOne({
        filter:{_id: postId, createdBy: req.user._id}
      });

      if(!post){
        throw new AppError("Post not found or you are not the owner of this post", )
      }

      if(post.attachments?.length){
        await this.cloudinaryService.deleteMany(post.attachments)
      }

      await this._postRepo.deleteOne({filter:{_id: postId}})


      res.locals.response = {
      message:"Post deleted successfully",
      statusCode: 200,
    };
    next();

    }

  upload = async (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      throw new AppError("No file uploaded", 400);
    }

    const key = await this.cloudinaryService.uploadFile(req.file, {
      folder: `users/${req.user._id}`,
    });
    req.user.profileImage = key.public_id;
    await req.user.save();

    res.locals.response = {
      statusCode: 201,
      data: { url: key.secure_url, public_id: key.public_id },
    };
    next();
  };

  //     uploadPreSign = async(req:Request, res:Response,next:NextFunction)=>{

  //         // if (!req.file) {
  //         //     throw new AppError("No file uploaded",400)
  //         // }

  //         const key =  this.cloudinaryService.generateUploadSignature(`users/${req.user._id}`)
  //         // req.user.profileImage = key.uploadUrl
  //         // await req.user.save()

  //           res.locals.response = {
  //           statusCode:200,
  //           data: key
  //         };
  //         next()

  //     }

  //     confirmProfileImage = async (req: Request, res: Response, next: NextFunction) => {
  //   try {
  //     const { public_id, secure_url } = req.body;
  //     if (!public_id || !secure_url) {
  //       throw new AppError("public_id and secure_url are required", 400);
  //     }

  //     if (!public_id.startsWith(`users/${req.user._id}/`)) {
  //       throw new AppError("Invalid image", 403);
  //     }

  //     req.user.profileImage = { public_id, secure_url };
  //     await req.user.save();

  //     res.locals.response = {
  //       statusCode: 200,
  //       data: { profileImage: req.user.profileImage },
  //     };
  //     next();
  //   } catch (error) {
  //     next(error);
  //   }
  // };

  uploadManyFiles = async (req: Request, res: Response, next: NextFunction) => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files?.length) {
      throw new AppError("No files uploaded", 400);
    }

    const key = await this.cloudinaryService.uploadManyFiles(files, {
      folder: "posts",
    });

    res.status(201).json({
      message: "success",
      files: key.map((file) => ({
        url: file.secure_url,
        public_id: file.public_id,
      })),
    });
  };

  likePost = async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
      },
    });
    if (!post) throw new AppError("post not found", 404);

    const isLike = post.likes?.some(
      (id) => id.toString() == req.user._id.toString(),
    );

    const updateQuery = isLike
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const data = await this._postRepo.findOneAndUpdate({
      filter: { _id: postId, $or: [...PostAvailability(req)] },
      update: updateQuery,
    });

    res.locals.response = {
      message: isLike ? "unlike" : "like",
      data,
      statusCode: 200,
    };
    next();
  };
}

export default new PostService();
