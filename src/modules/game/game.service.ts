import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
// import { Types } from 'mongoose';

import { Game } from 'src/infra/database/schemas/game.schema';
import { Room } from 'src/infra/database/schemas/room.schema';
import { GameStateStore } from './game.state';
import { SubmitResultDto } from './dto/submit-result.dto';

// function oid(id: string) {
//   if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid id');
//   return new Types.ObjectId(id);
// }

@Injectable()
export class GameService {
  constructor(
    @InjectModel(Game.name) private readonly gameModel: Model<Game>,
    @InjectModel(Room.name) private readonly roomModel: Model<Room>,
    private readonly state: GameStateStore,
  ) {}

  private async getGameByRoomOrThrow(roomId: string) {
    const room = await this.roomModel.findById(roomId).lean().exec();
    if (!room) throw new NotFoundException('Room not found');
    if (!room.activeGameId)
      throw new NotFoundException('No active game in room');

    const game = await this.gameModel.findById(room.activeGameId).lean().exec();
    if (!game) throw new NotFoundException('Game not found');
    return { room, game };
  }

  async getState(roomId: string) {
    const { game } = await this.getGameByRoomOrThrow(roomId);
    return {
      roomId,
      gameId: String(game._id),
      currentRound: game.currentRound,
      maxRounds: game.maxRounds,
      isFinished: game.isFinished,
      teams: game.teams.map((t) => ({
        id: t._id,
        name: t.name,
        players: t.players.map(String),
        score: t.score,
      })),
    };
  }

  async startNextRound(roomId: string) {
    const { game } = await this.getGameByRoomOrThrow(roomId);
    if (game.isFinished) throw new BadRequestException('Game already finished');

    if (game.currentRound >= game.maxRounds) {
      throw new BadRequestException(
        'Max rounds reached—finish the game instead',
      );
    }

    const next = game.currentRound + 1;
    await this.gameModel
      .updateOne({ _id: game._id }, { $set: { currentRound: next } })
      .exec();

    // prepare in-memory round state
    const teamIds: string[] = game.teams
      .map((t) => t._id?.toString())
      .filter((id): id is string => Boolean(id));
    this.state.resetRound(roomId, next, teamIds);

    return this.getState(roomId);
  }

  async getRound(roomId: string, roundNumber: number) {
    const { game } = await this.getGameByRoomOrThrow(roomId);

    if (roundNumber < 1 || roundNumber > game.maxRounds) {
      throw new BadRequestException('Invalid round number');
    }

    // ensure a round state exists (especially if server just restarted)
    const teamIds: string[] = game.teams
      .map((t) => t._id?.toString())
      .filter((id): id is string => Boolean(id));
    const st = this.state.ensureRound(roomId, roundNumber, teamIds);

    return {
      roomId,
      roundNumber,
      scores: Object.fromEntries(st.scores.entries()),
      events: st.events,
    };
  }

  async submitResult(
    roomId: string,
    roundNumber: number,
    dto: SubmitResultDto,
  ) {
    const { game } = await this.getGameByRoomOrThrow(roomId);
    if (game.isFinished) throw new BadRequestException('Game already finished');

    if (roundNumber !== game.currentRound) {
      throw new BadRequestException('You can only submit to the current round');
    }

    const team = game.teams.find(
      (t) => t._id && t._id.toString() === dto.teamId,
    );
    if (!team) throw new NotFoundException('Team not found in this game');

    // Map result -> delta (tweak if you want)
    const map = { correct: +1, skip: 0, forbidden: -1 };
    const delta =
      typeof dto.overrideDelta === 'number'
        ? dto.overrideDelta
        : map[dto.result];

    // 1) persist team total in Mongo (only if delta != 0)
    if (delta !== 0) {
      const updated = await this.gameModel
        .findOneAndUpdate(
          { _id: game._id, 'teams.id': dto.teamId },
          { $inc: { 'teams.$.score': delta } },
          { new: true },
        )
        .lean();
      if (!updated) throw new NotFoundException('Failed to update team score');
    }

    // 2) update in-memory round scores and append event
    const teamIds: string[] = game.teams
      .map((t) => t._id?.toString())
      .filter((id): id is string => Boolean(id));
    this.state.ensureRound(roomId, roundNumber, teamIds);
    this.state.addDelta(roomId, roundNumber, dto.teamId, delta, {
      ts: Date.now(),
      teamId: dto.teamId,
      result: dto.result,
      delta,
      wordText: dto.wordText ?? null,
    });

    // return round snapshot
    return this.getRound(roomId, roundNumber);
  }

  async scoreboard(roomId: string) {
    const { game } = await this.getGameByRoomOrThrow(roomId);
    const teams = game.teams
      .map((t) => ({ id: t._id, name: t.name, score: t.score }))
      .sort((a, b) => b.score - a.score);
    return { roomId, gameId: String(game._id), teams };
  }

  async end(roomId: string) {
    const { room, game } = await this.getGameByRoomOrThrow(roomId);
    if (!game.isFinished) {
      await this.gameModel
        .updateOne({ _id: game._id }, { $set: { isFinished: true } })
        .exec();
    }
    // mark room finished and clear activeGameId
    await this.roomModel
      .updateOne(
        { _id: room._id },
        { $set: { phase: 'finished', activeGameId: null } },
      )
      .exec();

    // optional: clear in-memory store
    this.state.clearRoom(roomId);

    return this.getState(roomId);
  }

  async getGameById(gameId: string) {
    const game = await this.gameModel.findById(gameId).exec();
    return game;
  }
}
