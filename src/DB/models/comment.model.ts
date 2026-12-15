import mongoose, { HydratedDocument, Types } from "mongoose"
import { OnModelEnum } from "../../common/enum/post.enum";


export interface IComment {
  content: string;
  attachments: string[];
  createdBy: Types.ObjectId;
  refId: Types.ObjectId;
  onModel: OnModelEnum;
  folderId: string;
  tags?: Types.ObjectId[];
  likes?: Types.ObjectId[];
}

const CommentSchema = new mongoose.Schema<IComment>(
  {
    attachments: [String],
    content: {
      type: String,
      required: function (this: IComment) {
        return !this.attachments?.length;
      },
      trim: true,
    },

    folderId: { type: String, trim: true },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    refId: { type: Types.ObjectId, refPath: "onModel", required: true },
    onModel:{type: String, enum: Object.values(OnModelEnum), required: true},
    // commentId: { type: Types.ObjectId, ref: "Comment" },      
    tags: [{ type: Types.ObjectId, ref: "User" }],
    likes: [{ type: Types.ObjectId, ref: "User" }],

  },
  {
    timestamps: true,
    strictQuery: true,
    toJSON:{virtuals: true},
    toObject:{virtuals: true}
  }
);

// CommentSchema.virtual("replies",{
//   ref:"Comment",
//   foreignField:"commentId",
//   localField:"_id"
// })

export type PostDocument = HydratedDocument<IComment>
const commentModel = (mongoose.models.Comment as mongoose.Model<IComment> )|| mongoose.model<IComment>("Comment",CommentSchema)

export default commentModel