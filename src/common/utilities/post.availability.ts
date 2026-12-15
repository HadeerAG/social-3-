import { Request } from "express";
import { AvilabilityEnum } from "../enum/post.enum";

export const PostAvailability = (req:Request)=>{
    return[
    {availability: AvilabilityEnum.public},
    {availability: AvilabilityEnum.onlyMe, createdBy: req.user._id},
    {availability: AvilabilityEnum.friends, createdBy: {$in:[...(req.user.friends || []), req.user._id]}},
    {tags: {$in:[req.user._id]}}
    ]

}