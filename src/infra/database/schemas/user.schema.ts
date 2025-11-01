import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Role } from 'src/shared/roles';

export type UserDocument = HydratedDocument<User>;

const DEFAULT_AVATAR_URL = [
  'https://i.pinimg.com/736x/0b/b2/3c/0bb23c732d4fe077c29c52367860f87d.jpg',
  'https://i.pinimg.com/originals/ca/58/48/ca5848928c34098d0586bd43988c5344.jpg',
  'https://i.pinimg.com/736x/01/08/dc/0108dc9c5f92343a30c2a2c72caada4b.jpg',
  'https://i.pinimg.com/564x/b1/53/b6/b153b6ddbad708ad41d09c638d5caa65.jpg',
  'https://i.pinimg.com/236x/9a/5e/83/9a5e8308b196db7e2327e124cadc2bc4.jpg',
  'https://i.pinimg.com/736x/a4/4c/bb/a44cbbcee50f6b351f7aa6c9035330d3.jpg',
  'https://i.pinimg.com/236x/91/ef/38/91ef38bf51209d07e8501f992cf3f7d6.jpg',
  'https://i.pinimg.com/474x/f7/d0/55/f7d055d76e8d42f2c4047be59723a792.jpg',
  'https://i.pinimg.com/474x/c6/2d/fd/c62dfd995ee7917fc351a4c27e1d05aa.jpg',
  'https://i.pinimg.com/474x/56/e5/3b/56e53bd754deedf4254a8172e0f7d580.jpg',
];

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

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
    default: () => pick(DEFAULT_AVATAR_URL),
  })
  avatarUrl: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ default: 0, min: 0 })
  totalGames: number;

  @Prop({ default: 0, min: 0 })
  totalWins: number;

  @Prop({ type: String, default: Role.User, enum: Role })
  role: Role;

  @Prop({ default: null })
  refreshToken: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// UserSchema.index({ email: 1 }, { unique: true });
// UserSchema.index({ username: 1 }, { unique: true });
UserSchema.index({ 'refreshTokens.tokenHash': 1 });
