import mongoose, { HydratedDocument, Types } from "mongoose"
import { allowEnum, AvilabilityEnum } from "../../common/enum/post.enum";

export interface IPost {
  content: string;
  attachments: string[];
  createdBy: Types.ObjectId;
  folderId: string;
  tags?: Types.ObjectId[];
  likes?: Types.ObjectId[];
  allowComment?: allowEnum;
  availability?: AvilabilityEnum;
}

const PostSchema = new mongoose.Schema<IPost>(
  {
    attachments: [String],
    content: {
      type: String,
      required: function (this: IPost) {
        return !this.attachments?.length;
      },
      trim: true,
    },

    folderId: { type: String, trim: true },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    tags: [{ type: Types.ObjectId, ref: "User" }],
    likes: [{ type: Types.ObjectId, ref: "User" }],
    allowComment: { type: String, enum: allowEnum, default: allowEnum.allow },
    availability: {
      type: String,
      enum: AvilabilityEnum,
      default: AvilabilityEnum.public,
    },
  },
  {
    timestamps: true,
    strictQuery: true,
    toJSON:{virtuals:true},
    toObject:{virtuals: true}
    
  }
);

PostSchema.virtual("Comments",{
  ref:"Comment",
  localField:"_id",
  foreignField:"postId"
})

export type PostDocument = HydratedDocument<IPost>
const postModel = (mongoose.models.Post as mongoose.Model<IPost> )|| mongoose.model<IPost>("Post",PostSchema)

export default postModel