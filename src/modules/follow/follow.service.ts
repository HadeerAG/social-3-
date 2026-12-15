import { NextFunction, Request, Response } from "express";
import { FollowRepository } from "../../DB/repositories/follow.repository";
import { AppError } from "../../common/utilities/globalErrorHandeling.js";
import userModel from "../../DB/models/user.model.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";
import { Types } from "mongoose";
import { ProfileVisibility } from "../../common/enum/user.enum.js";
import { followModel } from "../../DB/models/follow.model.js";
import { Decrypt } from "../../common/security/encrypt.js";

class FollowService {

    private readonly _followRepo = new FollowRepository()

    constructor(){}

    follow = async(req:Request, res:Response, next: NextFunction )=>{
        const followerId = req.user._id;
        const followingId = new Types.ObjectId(req.params.id as string);


        if (followerId.toString() === followingId) {
            throw new AppError("You can't follow yourself",400)
        }

        const target = await new UserRepository().findById({id:followingId})
        if(!target) throw new AppError("User not found", 404);

        try {
            await new FollowRepository().create({
                data:{
                    follower: followerId,
                    following: followingId 
                }
            })
        } catch (error: any) {
            if (error.code=== 11000) {
                throw new AppError("You already follow this user",409)
            }
            throw error
        }

        res.locals.response = {
            statusCode:201,
            message:"Accound followed successfully"
        }
        next();
        

    }

    unfollow = async(req:Request, res:Response, next: NextFunction )=>{
        const result = await new FollowRepository().deleteOne({
            filter:{
                follower: req.user._id,
                following: new Types.ObjectId(req.params.id as string) 
            }
        });

        if (result.deletedCount === 0) {
            throw new AppError("You don't follow this user",404)
        }

        res.locals.response ={
            statusCode: 200,
            message: "Account unfollowed successfully"
        }
        next();
    }

    getPublicProfile = async (req:Request, res:Response, next: NextFunction )=>{
        const target = await new UserRepository().findById({id: req.params.id});
        if(!target) throw new AppError("User not found", 404);

        const isOwner = req.user._id.equals(target._id);
        const { profileVisibility, showEmail, showPhone} = target.settings;

        if(!isOwner){
            if(profileVisibility === ProfileVisibility.private)
                throw new AppError("This profile is private", 403);
            if(profileVisibility === ProfileVisibility.followers){
                const isFollower = await followModel.exists({
                    follower: req.user._id,
                    following: target._id
                });
            if(!isFollower) throw new AppError("Only followers can see this profile", 403);
            }
        }

        const data: Record<string, any> = {
            fName: target.fName,
            lName: target.lName
        }
        if(isOwner || showEmail) data.email = target.email;
        if(isOwner || showPhone) data.phone = Decrypt(target.email);

        res.locals.response = {
            data
        }
    }


}

export default new FollowService()