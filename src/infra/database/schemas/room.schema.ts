import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RoomDocument = HydratedDocument<Room>;

@Schema({ _id: false, timestamps: false })
class RoomPlayer {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, default: null })
  teamId?: string | null; // team assignment (during lobby), not required
}

const RoomPlayerSchema = SchemaFactory.createForClass(RoomPlayer);

@Schema({ timestamps: true, versionKey: false })
export class Room {
  @Prop({
    required: true,
    unique: true,
    trim: true,
    minlength: 2,
    maxlength: 60,
  })
  name: string;

  @Prop({ default: false })
  status: boolean;

  @Prop({ type: [RoomPlayerSchema], default: [] })
  players: RoomPlayer[];

  @Prop({ type: Types.ObjectId, ref: 'Game', default: null })
  currentGameId?: Types.ObjectId | null;
}

export const RoomSchema = SchemaFactory.createForClass(Room);

// Useful lookups
RoomSchema.index({ name: 1 }, { unique: true });
RoomSchema.index({ isGameStarted: 1 });
RoomSchema.index({ 'players.userId': 1 });
