import { Model } from "mongoose";
import { IFollow} from "../models/follow.model.js";
import { DBRepository } from "./db.repository.js";
import { followModel } from './../models/follow.model';

export class FollowRepository extends DBRepository<IFollow>{
    constructor(public readonly model: Model<IFollow> = followModel){
        super(model)
    }
}