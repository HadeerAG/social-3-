import mongoose, { HydratedDocument, Schema, Types } from "mongoose";

export interface IFollow{
    follower: Types.ObjectId;
    following: Types.ObjectId;
}

const followSchema = new Schema<IFollow>(
    {
        follower:{
            type: Schema.Types.ObjectId,
            ref:"User",
            required: true
        },
        following:{
            type: Schema.Types.ObjectId,
            ref:"User",
            required: true
        }
    },
    {
        timestamps: true
    }
);
followSchema.index({
    follower:1,
    following:1
},
{ unique: true}
);
export type followDocument = HydratedDocument<IFollow>
export const followModel = (mongoose.models.Follow as mongoose.Model<IFollow>) || mongoose.model<IFollow>("Follow",followSchema)
