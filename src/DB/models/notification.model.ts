import mongoose, { Schema, Types, HydratedDocument } from "mongoose";
import { NotificationTargetEnum, NotificationTypeEnum } from "../../common/enum/notification.enum";



export interface INotification {
  recipient_id: Types.ObjectId;
  sender_id: Types.ObjectId;
  type: NotificationTypeEnum;
  target_id: Types.ObjectId;
  target_model: NotificationTargetEnum;
  is_read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type HNotificationDoc = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>(
  {
    recipient_id: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sender_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: Object.values(NotificationTypeEnum), required: true },
    target_id: { type: Schema.Types.ObjectId, required: true, refPath: "target_model" },
    target_model: { type: String, enum: Object.values(NotificationTargetEnum), required: true },
    is_read: { type: Boolean, default: false },
  },
  {
    timestamps: true, 
  }
);


notificationSchema.index({ recipient_id: 1, is_read: 1, createdAt: -1 });


notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", notificationSchema);

export default NotificationModel;