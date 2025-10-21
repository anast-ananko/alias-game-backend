import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ChatMessageDocument = HydratedDocument<ChatMessage>;

@Schema({ timestamps: true })
export class ChatMessage {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true })
  room: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 1000 })
  content: string;

  // createdAt, updatedAt via timestamps
}

export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessage);

// Fast queries for room history & moderation
ChatMessageSchema.index({ room: 1, createdAt: -1 });
ChatMessageSchema.index({ user: 1, createdAt: -1 });
