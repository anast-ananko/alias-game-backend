import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Game } from '../../infra/database/schemas/game.schema';
import { Room } from '../../infra/database/schemas/room.schema';
import { RoomRealtimeService } from '../room/room-realtime.service';
import { TimerService } from './timer.service';
import { SimilarityService } from '../words/similarity.service';
import { GuessDto } from './dto/guess.dto';

type TeamLean = {
  _id: string; // matches your subdoc schema
  name: string;
  score: number;
  players: Types.ObjectId[];
};

type GameLean = {
  _id: Types.ObjectId;
  roomId: Types.ObjectId;
  currentRound: number;
  maxRounds: number;
  isFinished: boolean;
  teams: TeamLean[];
};

type RoomLean = {
  _id: Types.ObjectId;
  name: string;
  members: Types.ObjectId[];
  phase: 'waiting' | 'inGame' | 'finished';
  activeGameId: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  teams: TeamLean[];
};

@Injectable()
export class GameService {
  constructor(
    @InjectModel(Game.name) private readonly gameModel: Model<Game>,
    @InjectModel(Room.name) private readonly roomModel: Model<Room>,
    private readonly realtime: RoomRealtimeService,
    private readonly timers: TimerService,
    private readonly similarity: SimilarityService,
  ) {}

  /** Helper: fetch active game (typed, lean) */
  private async getActiveGame(roomId: string) {
    const room = await this.roomModel.findById(roomId).lean<RoomLean>().exec();
    if (!room) throw new NotFoundException('Room not found');
    if (!room.activeGameId)
      throw new BadRequestException('No active game in room');

    const game = await this.gameModel
      .findById(room.activeGameId)
      .lean<GameLean>()
      .exec();
    if (!game) throw new NotFoundException('Game not found');

    return { room, game };
  }

  /** GET /rooms/:roomId/game */
  async getGame(roomId: string) {
    const { game } = await this.getActiveGame(roomId);
    return {
      gameId: String(game._id),
      roomId: String(game.roomId),
      currentRound: game.currentRound,
      maxRounds: game.maxRounds,
      isFinished: game.isFinished,
      teams: game.teams.map((t) => ({
        id: t._id,
        name: t.name,
        score: t.score,
        players: t.players.map(String),
      })),
    };
  }

  /** POST /rooms/:roomId/game/rounds/start  (or .../rounds) */
  async startRound(roomId: string) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game finished');
    if (game.currentRound >= game.maxRounds) {
      throw new BadRequestException('Max rounds reached—finish the game');
    }

    const next = game.currentRound + 1;
    const updated = await this.gameModel
      .findOneAndUpdate(
        { _id: game._id, isFinished: false },
        { $set: { currentRound: next } },
        { new: true },
      )
      .lean<GameLean>()
      .exec();

    this.realtime.roundStarted(roomId, { round: updated!.currentRound });
    return {
      roomId,
      currentRound: updated!.currentRound,
      maxRounds: updated!.maxRounds,
    };
  }

  /** POST /rooms/:roomId/game/turns/start */
  async startTurn(roomId: string, teamId: string, durationSeconds: number) {
    const { game } = await this.getActiveGame(roomId);
    if (!game.teams.some((t) => t._id.toString() === teamId)) {
      throw new BadRequestException('Unknown team');
    }

    const endsAt = new Date(Date.now() + durationSeconds * 1000).toISOString();
    this.timers.startTurn(roomId, durationSeconds * 1000, () => {
      this.realtime.turnEnded(roomId, {
        teamId,
        round: game.currentRound,
        reason: 'timeout',
      });
    });

    this.realtime.turnStarted(roomId, {
      teamId,
      endsAt,
      round: game.currentRound,
    });

    return { teamId, endsAt, round: game.currentRound };
  }

  /** POST /rooms/:roomId/game/turns/end */
  async endTurn(roomId: string, teamId: string) {
    const { game } = await this.getActiveGame(roomId);
    if (!game.teams.some((t) => t._id.toString() === teamId)) {
      throw new BadRequestException('Unknown team');
    }
    this.timers.stopTurn(roomId);
    this.realtime.turnEnded(roomId, {
      teamId,
      round: game.currentRound,
      reason: 'manual',
    });
    return { ok: true };
  }

  /**
   * Server-side referee for a spoken/typed guess.
   * Uses SimilarityService to decide: 'correct' | 'forbidden' | 'wrong'
   * Applies delta (+1/0/-1) and emits WORD_RESULT_SUBMITTED.
   */
  async judgeGuess(roomId: string, dto: GuessDto) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game finished');

    const team = game.teams.find(
      (t) => t._id.toString() === dto.teamId.toString(),
    );
    if (!team) throw new BadRequestException('Unknown team');

    let result: 'correct' | 'skip' | 'forbidden' = 'skip';
    if (this.similarity.isDerivative(dto.wordText, dto.guessText)) {
      result = 'forbidden';
    } else if (this.similarity.isSimilar(dto.wordText, dto.guessText)) {
      result = 'correct';
    } else {
      result = 'skip';
    }

    const map = { correct: +1, skip: 0, forbidden: -1 } as const;
    const delta = map[result];

    if (delta !== 0) {
      const ok = await this.gameModel.updateOne(
        {
          _id: game._id,
          'teams._id': new Types.ObjectId(dto.teamId),
          isFinished: false,
        },
        { $inc: { 'teams.$.score': delta } },
      );
      if (ok.matchedCount === 0) {
        throw new NotFoundException('Failed to update team score');
      }
    }

    // Read back team score
    const fresh = await this.gameModel
      .findById(game._id, { teams: 1 })
      .lean<{ teams: { _id: string; score: number }[] }>()
      .exec();
    // const newScore = fresh!.teams.find((t) => t.id === dto.teamId)!.score;
    const newScore = fresh!.teams.find(
      (t) => t._id.toString() === dto.teamId,
    )!.score;

    // Log round event in memory
    this.realtime.wordResultSubmitted(roomId, {
      teamId: dto.teamId,
      round: game.currentRound,
      result,
      delta,
      wordText: dto.wordText,
      guessText: dto.guessText,
    });

    return { result, delta, newScore };
  }

  /** POST /rooms/:roomId/game/submit */
  async submitResult(
    roomId: string,
    teamId: string,
    result: 'correct' | 'skip' | 'forbidden',
    overrideDelta?: number,
    wordText?: string,
  ) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game already finished');
    if (!game.teams.some((t) => t._id === teamId)) {
      throw new BadRequestException('Unknown team');
    }

    const map = { correct: +1, skip: 0, forbidden: -1 } as const;
    const delta =
      typeof overrideDelta === 'number' ? overrideDelta : map[result];

    if (delta !== 0) {
      // atomic team score update
      const ok = await this.gameModel
        .updateOne(
          { _id: game._id, 'teams.id': teamId, isFinished: false },
          { $inc: { 'teams.$.score': delta } },
        )
        .exec();

      if (ok.matchedCount === 0) {
        throw new NotFoundException('Failed to update team score');
      }
    }

    // read back only the team’s new score
    const fresh = await this.gameModel
      .findById(game._id, { teams: 1 })
      .lean<GameLean>()
      .exec();

    const t = fresh!.teams.find((t) => t._id === teamId)!;
    const newScore = t.score;

    // broadcast
    this.realtime.scoreUpdated(roomId, { teamId, delta, newScore });

    return {
      roomId,
      teamId,
      delta,
      newScore,
      wordText: wordText ?? null,
      round: game.currentRound,
    };
  }

  /** GET /rooms/:roomId/game/scoreboard */
  async scoreboard(roomId: string) {
    const { game } = await this.getActiveGame(roomId);
    const teams = game.teams
      .map((t) => ({ id: t._id, name: t.name, score: t.score }))
      .sort((a, b) => b.score - a.score);
    return { roomId, gameId: String(game._id), teams };
  }

  /** POST /rooms/:roomId/game/end */
  async endGame(roomId: string) {
    const { room, game } = await this.getActiveGame(roomId);

    const updated = await this.gameModel
      .findByIdAndUpdate(
        game._id,
        { $set: { isFinished: true } },
        { new: true, projection: { teams: 1 } },
      )
      .lean<GameLean>()
      .exec();

    await this.roomModel
      .updateOne(
        { _id: room._id },
        { $set: { phase: 'finished', activeGameId: null } },
      )
      .exec();

    const finalScores = Object.fromEntries(
      updated!.teams.map((t) => [t._id, t.score]),
    );
    this.realtime.gameEnded(roomId, { finalScores });
    return { finalScores };
  }

  async getGameById(gameId: string) {
    const game = await this.gameModel.findById(gameId).exec();
    return game;
  }
}
