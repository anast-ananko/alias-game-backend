import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type GameDocument = HydratedDocument<Game>;

// Embedded scoring per round
@Schema({ _id: false, timestamps: false })
class RoundScore {
  @Prop({ type: String, required: true }) // references Team._id (string)
  teamId: string;

  @Prop({ type: Number, required: true, min: 0 })
  score: number;
}
const RoundScoreSchema = SchemaFactory.createForClass(RoundScore);

// Embedded round
@Schema({ _id: false, timestamps: false })
class Round {
  @Prop({ type: Number, required: true, min: 1 })
  roundNumber: number;

  @Prop({ type: [RoundScoreSchema], default: [] })
  scores: RoundScore[];
}
const RoundSchema = SchemaFactory.createForClass(Round);

// Embedded team inside a game (has its own id scoped to the game)
@Schema({ _id: true, timestamps: false })
class Team {
  @Prop({
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 40,
  })
  name: string;

  @Prop({ type: Number, default: 0, min: 0 })
  score: number;

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  playerIds: Types.ObjectId[];
}
const TeamSchema = SchemaFactory.createForClass(Team);

@Schema({ timestamps: true })
export class Game {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true })
  roomId: Types.ObjectId;

  @Prop({ type: [TeamSchema], default: [] })
  teams: Team[];

  @Prop({ type: [RoundSchema], default: [] })
  rounds: Round[];

  @Prop({ type: Number, default: 1, min: 1 })
  currentRound: number;

  @Prop({ type: Number, default: 5, min: 1, max: 50 })
  maxRounds: number;

  @Prop({ type: Boolean, default: false })
  isFinished: boolean;
}

export const GameSchema = SchemaFactory.createForClass(Game);

// Helpful indexes
GameSchema.index({ roomId: 1, isFinished: 1 });
GameSchema.index({ 'teams.playerIds': 1 });
