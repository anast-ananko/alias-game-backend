import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

import { Team, TeamSchema } from './team.schema';

export type GameDocument = HydratedDocument<Game>;

@Schema({ timestamps: true })
export class Game {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true })
  roomId: Types.ObjectId;

  @Prop({ default: 1, min: 1 })
  currentRound: number;

  @Prop({ default: 5, min: 1, max: 50 })
  maxRounds: number;

  @Prop({ default: false })
  isFinished: boolean;

  @Prop({ type: [TeamSchema], default: [] })
  teams: Team[];

  @Prop({ type: [Types.ObjectId], ref: 'Word', default: [] })
  usedWords: Types.ObjectId[];

  // ✅ NEW: persisted rotation order + pointer
  @Prop({ type: [String], default: [] })
  teamOrder: string[];

  @Prop({ default: 0, min: 0 })
  currentTeamIndex: number;

  // ✅ NEW: persisted active turn (public meta + private wordId)
  @Prop({
    type: {
      teamId: { type: String, default: null },
      round: { type: Number, default: null },
      endsAt: { type: Date, default: null },
      wordId: { type: Types.ObjectId, ref: 'Word', default: null },
      describerUserId: { type: Types.ObjectId, ref: 'User', default: null },
    },
    _id: false,
    default: {},
  })
  turn: {
    teamId: string | null;
    round: number | null;
    endsAt: Date | null;
    wordId: Types.ObjectId | null;
    describerUserId?: Types.ObjectId | null;
  };
}

export const GameSchema = SchemaFactory.createForClass(Game);
