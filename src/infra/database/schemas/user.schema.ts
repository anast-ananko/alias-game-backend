import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Role } from 'src/shared/roles';

export type UserDocument = HydratedDocument<User>;

const DEFAULT_AVATAR_URL =
  'https://i.pinimg.com/736x/0b/b2/3c/0bb23c732d4fe077c29c52367860f87d.jpg';

@Schema({ timestamps: true })
export class User {
  readonly _id?: Types.ObjectId;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  })
  email: string;

  @Prop({
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 50,
  })
  username: string;

  @Prop({
    default: DEFAULT_AVATAR_URL,
  })
  avatarUrl: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ default: 0, min: 0 })
  totalGames: number;

  @Prop({ default: 0, min: 0 })
  totalWins: number;

  @Prop({ default: Role.User, enum: Role })
  role: Role;

  @Prop({ default: null })
  refreshToken: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// UserSchema.index({ email: 1 }, { unique: true });
// UserSchema.index({ username: 1 }, { unique: true });
UserSchema.index({ 'refreshTokens.tokenHash': 1 });
