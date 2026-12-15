import { Model } from "mongoose";
import userModel, { IUser } from "../models/user.model.js";
import { DBRepository } from "./db.repository.js";

export class UserRepository extends DBRepository<IUser>{
    constructor(public readonly model: Model<IUser> = userModel){
        super(model)
    }
}