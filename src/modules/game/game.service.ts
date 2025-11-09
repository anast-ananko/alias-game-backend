/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-misused-promises */
// src/modules/game/game.service.ts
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
// CHANGED: import WordsService (server selects words)
import { WordsService } from '../words/words.service';

type TeamLean = {
  _id: Types.ObjectId; // CHANGED: use ObjectId consistently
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
  // CHANGED: persisted rotation + active turn
  teamOrder: string[];
  currentTeamIndex: number;
  turn: {
    teamId: string | null;
    round: number | null;
    endsAt: Date | null;
    wordId: Types.ObjectId | null;
    describerUserId?: Types.ObjectId | null;
  } | null;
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
    // CHANGED: inject WordsService
    private readonly words: WordsService,
  ) {}

  // CHANGED: compute next team from persisted rotation
  private async getExpectedTeamId(game: GameLean): Promise<string | null> {
    if (!game.teamOrder?.length) return null;

    const normalizedIndex = game.currentTeamIndex % game.teamOrder.length;

    if (normalizedIndex !== game.currentTeamIndex) {
      await this.gameModel
        .updateOne(
          { _id: game._id },
          { $set: { currentTeamIndex: normalizedIndex } },
        )
        .exec();
    }

    return game.teamOrder[normalizedIndex];
  }

  /** Helper: fetch active game & ensure rotation bootstrapped */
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

    // CHANGED: init teamOrder once if missing (backward compatible)
    if (!game.teamOrder || game.teamOrder.length === 0) {
      const teamOrder = game.teams.map((t) => t._id.toString());
      await this.gameModel.updateOne(
        { _id: game._id },
        { $set: { teamOrder, currentTeamIndex: 0 } },
      );
      game.teamOrder = teamOrder;
      game.currentTeamIndex = 0;
    }

    // ensure turn field always exists as object
    if (!game.turn) {
      game.turn = {
        teamId: null,
        round: null,
        endsAt: null,
        wordId: null,
        describerUserId: null,
      };
    }

    return { room, game };
  }

  /** GET /rooms/:roomId/game */
  async getGame(roomId: string) {
    const { game } = await this.getActiveGame(roomId);

    const expectedTeamId = await this.getExpectedTeamId(game);

    return {
      gameId: String(game._id),
      roomId: String(game.roomId),
      currentRound: game.currentRound,
      maxRounds: game.maxRounds,
      isFinished: game.isFinished,
      teams: game.teams.map((t) => ({
        id: t._id.toString(),
        name: t.name,
        score: t.score,
        players: t.players.map(String),
      })),
      // CHANGED: expose presentable turn/rotation info for UI
      expectedTeamId: expectedTeamId,
      turn: game.turn
        ? {
            teamId: game.turn.teamId,
            round: game.turn.round,
            endsAt: game.turn.endsAt,
            describerUserId: game.turn.describerUserId
              ? game.turn.describerUserId.toString()
              : null,
          }
        : null,
    };
  }

  /** POST /rooms/:roomId/game/rounds/start */
  async startRound(roomId: string) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game finished');
    if (game.currentRound >= game.maxRounds) {
      throw new BadRequestException('Max rounds reached—finish the game');
    }

    const next = game.currentRound + 1;
    // CHANGED: reset index + clear active turn at round start
    const updated = await this.gameModel
      .findOneAndUpdate(
        { _id: game._id, isFinished: false },
        {
          $set: {
            currentRound: next,
            currentTeamIndex: 0,
            turn: {
              teamId: null,
              round: null,
              endsAt: null,
              wordId: null,
              describerUserId: null,
            },
          },
        },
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
  async startTurn(
    roomId: string,
    teamIdFromClient: string | null,
    durationSeconds: number,
  ) {
    const { game } = await this.getActiveGame(roomId);

    const expected = await this.getExpectedTeamId(game); // CHANGED
    if (!expected) throw new BadRequestException('No teams available');

    // CHANGED: server enforces rotation; client-selected team is advisory only
    if (teamIdFromClient && teamIdFromClient !== expected) {
      throw new BadRequestException('Not your turn');
    }
    const teamId = expected;

    const team = game.teams.find((t) => t._id.toString() === teamId);
    if (!team) throw new BadRequestException('Unknown team');
    if (!team.players || team.players.length === 0) {
      throw new BadRequestException('Team has no players');
    }

    // CHANGED: choose describer randomly from team players
    const describerUserId =
      team.players[Math.floor(Math.random() * team.players.length)];

    // CHANGED: server picks the word using Game.usedWords via WordsService
    const wordDoc = await this.words
      .findRandom(String(game._id))
      .catch(() => null);

    const endsAt = new Date(Date.now() + durationSeconds * 1000);

    // persist active turn
    await this.gameModel.updateOne(
      { _id: game._id, isFinished: false },
      {
        $set: {
          turn: {
            teamId,
            round: game.currentRound,
            endsAt,
            wordId: wordDoc?._id ?? null,
            describerUserId,
          },
        },
      },
    );

    // server timer → advance to next team on timeout
    this.timers.startTurn(roomId, durationSeconds * 1000, async () => {
      await this.gameModel.updateOne(
        { _id: game._id },
        {
          $set: {
            'turn.teamId': null,
            'turn.round': null,
            'turn.endsAt': null,
            'turn.wordId': null,
            'turn.describerUserId': null,
          },
          $inc: { currentTeamIndex: 1 },
        },
      );

      this.realtime.turnEnded(roomId, {
        teamId,
        round: game.currentRound,
        reason: 'timeout',
      });
    });

    // CHANGED: broadcast public info (no word)
    this.realtime.turnStarted(roomId, {
      teamId,
      endsAt: endsAt.toISOString(),
      round: game.currentRound,
      describerUserId: describerUserId.toString(),
    });

    // CHANGED: return word ONLY in HTTP response (only caller sees it)
    const word = wordDoc
      ? {
          id: String(wordDoc._id),
          text: wordDoc.text,
          category: (wordDoc as any).category,
        }
      : null;

    return {
      teamId,
      endsAt: endsAt.toISOString(),
      round: game.currentRound,
      describerUserId: describerUserId.toString(),
      word, // frontend: show only if current user.id === describerUserId
    };
  }

  /** POST /rooms/:roomId/game/turns/end */
  async endTurn(roomId: string, teamId: string) {
    const { game } = await this.getActiveGame(roomId);

    // CHANGED: only active team can end its turn
    if (!game.turn?.teamId || game.turn.teamId !== teamId) {
      throw new BadRequestException('No active turn for this team');
    }

    this.timers.stopTurn(roomId);

    await this.gameModel.updateOne(
      { _id: game._id },
      {
        $set: {
          'turn.teamId': null,
          'turn.round': null,
          'turn.endsAt': null,
          'turn.wordId': null,
          'turn.describerUserId': null,
        },
        $inc: { currentTeamIndex: 1 },
      },
    );

    this.realtime.turnEnded(roomId, {
      teamId,
      round: game.currentRound,
      reason: 'manual',
    });

    return { ok: true };
  }

  /**
   * POST /rooms/:roomId/game/guess
   * Server-side referee: judges guess against server-tracked word, applies delta, broadcasts.
   */
  async judgeGuess(roomId: string, dto: GuessDto) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game finished');
    if (game.turn?.teamId !== dto.teamId) {
      throw new BadRequestException('No active turn for this team');
    }

    const team = game.teams.find((t) => t._id.toString() === dto.teamId);
    if (!team) throw new BadRequestException('Unknown team');

    // CHANGED: judge against *server* word, ignore client wordText
    const wordId = game.turn.wordId;
    if (!wordId) throw new BadRequestException('No active word');
    const wordDoc = await this.words.findById(String(wordId));
    if (!wordDoc) throw new NotFoundException('Word not found');

    let result: 'correct' | 'skip' | 'forbidden' = 'skip';
    if (this.similarity.isDerivative(wordDoc.text, dto.guessText)) {
      result = 'forbidden';
    } else if (this.similarity.isSimilar(wordDoc.text, dto.guessText)) {
      result = 'correct';
    }

    const map = { correct: +1, skip: 0, forbidden: -1 } as const;
    const delta = map[result];

    if (delta !== 0) {
      const ok = await this.gameModel.updateOne(
        {
          _id: game._id,
          'teams._id': new Types.ObjectId(dto.teamId), // CHANGED: positional on _id
          isFinished: false,
        },
        { $inc: { 'teams.$.score': delta } },
      );
      if (ok.matchedCount === 0) {
        throw new NotFoundException('Failed to update team score');
      }
    }

    // public event
    this.realtime.wordResultSubmitted(roomId, {
      teamId: dto.teamId,
      round: game.currentRound,
      result,
      delta,
    });

    // CHANGED: roll next word for the same turn (unless forbidden)
    if (result !== 'forbidden') {
      const next = await this.words
        .findRandom(String(game._id))
        .catch(() => null);
      await this.gameModel.updateOne(
        { _id: game._id },
        { $set: { 'turn.wordId': next?._id ?? null } },
      );
      // return the next word privately to the caller
      return {
        result,
        delta,
        newScore: (await this.scoreboard(roomId)).teams.find(
          (t) => t.id === dto.teamId,
        )!.score,
        currentWord: next
          ? {
              id: String(next._id),
              text: next.text,
              category: (next as any).category,
            }
          : null,
      };
    }

    // forbidden → clear word to force a new one next request
    await this.gameModel.updateOne(
      { _id: game._id },
      { $set: { 'turn.wordId': null } },
    );

    return {
      result,
      delta,
      newScore: (await this.scoreboard(roomId)).teams.find(
        (t) => t.id === dto.teamId,
      )!.score,
      currentWord: null,
    };
  }

  /** POST /rooms/:roomId/game/submit  (manual override path still supported) */
  async submitResult(
    roomId: string,
    teamId: string,
    result: 'correct' | 'skip' | 'forbidden',
    overrideDelta?: number,
    wordText?: string,
  ) {
    const { game } = await this.getActiveGame(roomId);
    if (game.isFinished) throw new BadRequestException('Game already finished');
    if (!game.teams.some((t) => t._id.toString() === teamId)) {
      // CHANGED: compare as strings
      throw new BadRequestException('Unknown team');
    }

    const map = { correct: +1, skip: 0, forbidden: -1 } as const;
    const delta =
      typeof overrideDelta === 'number' ? overrideDelta : map[result];

    if (delta !== 0) {
      // CHANGED: positional update by _id
      const ok = await this.gameModel
        .updateOne(
          {
            _id: game._id,
            'teams._id': new Types.ObjectId(teamId),
            isFinished: false,
          },
          { $inc: { 'teams.$.score': delta } },
        )
        .exec();

      if (ok.matchedCount === 0) {
        throw new NotFoundException('Failed to update team score');
      }
    }

    // read back only the team’s new score (lean view)
    const fresh = await this.gameModel
      .findById(game._id, { teams: 1 })
      .lean<{ teams: { _id: Types.ObjectId; score: number }[] }>()
      .exec();

    const t = fresh!.teams.find((t) => t._id.toString() === teamId)!;
    const newScore = t.score;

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
      .map((t) => ({ id: t._id.toString(), name: t.name, score: t.score }))
      .sort((a, b) => b.score - a.score);
    return { roomId, gameId: String(game._id), teams };
  }

  /** POST /rooms/:roomId/game/end */
  async endGame(roomId: string) {
    const { room, game } = await this.getActiveGame(roomId);

    // CHANGED: clear persisted turn + stop timer
    await this.gameModel.updateOne(
      { _id: game._id },
      {
        $set: {
          isFinished: true,
          turn: { teamId: null, round: null, endsAt: null, wordId: null },
        },
      },
    );
    this.timers.stopTurn(roomId);

    await this.roomModel.updateOne(
      { _id: room._id },
      { $set: { phase: 'finished', activeGameId: null } },
    );

    const fresh = await this.gameModel.findById(game._id).lean<GameLean>();
    const finalScores = Object.fromEntries(
      fresh!.teams.map((t) => [t._id.toString(), t.score]),
    );
    this.realtime.gameEnded(roomId, { finalScores });
    return { finalScores };
  }

  async getGameById(gameId: string) {
    const game = await this.gameModel.findById(gameId).exec();
    return game;
  }
}
