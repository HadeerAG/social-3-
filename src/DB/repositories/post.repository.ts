import { Model } from "mongoose";
import { DBRepository } from "./db.repository";
import postModel, { IPost } from "../models/post.model";

export class PostRepository extends DBRepository<IPost> {
  constructor(public readonly model: Model<IPost> = postModel) {
    super(model);
  }
}
