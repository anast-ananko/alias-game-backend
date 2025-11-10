/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { GameService } from './game.service';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { Game } from 'src/infra/database/schemas/game.schema';
import { Room } from 'src/infra/database/schemas/room.schema';
import { RoomRealtimeService } from '../room/room-realtime.service';
import { TimerService } from './timer.service';
import { SimilarityService } from '../words/similarity.service';
import { WordsService } from '../words/words.service';

describe('GameService', () => {
  let service: GameService;
  let gameModel: any;
  let roomModel: any;
  let realtime: jest.Mocked<RoomRealtimeService>;
  let timers: jest.Mocked<TimerService>;
  let similarity: jest.Mocked<SimilarityService>;
  let words: jest.Mocked<WordsService>;

  const roomId = new Types.ObjectId().toString();
  const gameId = new Types.ObjectId().toString();
  const teamId = new Types.ObjectId().toString();
  const playerId = new Types.ObjectId().toString();
  const wordId = new Types.ObjectId().toString();

  const baseRoom = {
    _id: new Types.ObjectId(roomId),
    activeGameId: new Types.ObjectId(gameId),
    phase: 'inGame',
  };

  const baseGame = {
    _id: new Types.ObjectId(gameId),
    roomId: new Types.ObjectId(roomId),
    currentRound: 1,
    maxRounds: 5,
    isFinished: false,
    teams: [
      {
        _id: new Types.ObjectId(teamId),
        name: 'Team A',
        score: 0,
        players: [new Types.ObjectId(playerId)],
      },
    ],
    teamOrder: [teamId],
    currentTeamIndex: 0,
    turn: {
      teamId: teamId,
      round: 1,
      endsAt: new Date(),
      wordId: new Types.ObjectId(wordId),
      describerUserId: new Types.ObjectId(playerId),
    },
  };

  beforeEach(async () => {
    const mockModel = () => ({
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findOneAndUpdate: jest.fn(),
      findOne: jest.fn(),
      updateOne: jest.fn(),
      lean: jest.fn(),
      exec: jest.fn(),
      create: jest.fn(),
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameService,
        { provide: getModelToken(Game.name), useFactory: mockModel },
        { provide: getModelToken(Room.name), useFactory: mockModel },
        {
          provide: RoomRealtimeService,
          useValue: {
            roundStarted: jest.fn(),
            turnStarted: jest.fn(),
            turnEnded: jest.fn(),
            wordResultSubmitted: jest.fn(),
            scoreUpdated: jest.fn(),
            gameEnded: jest.fn(),
          },
        },
        {
          provide: TimerService,
          useValue: {
            startTurn: jest.fn(),
            stopTurn: jest.fn(),
          },
        },
        {
          provide: SimilarityService,
          useValue: {
            isSimilar: jest.fn().mockReturnValue(false),
            isDerivative: jest.fn().mockReturnValue(false),
          },
        },
        {
          provide: WordsService,
          useValue: {
            findRandom: jest
              .fn()
              .mockResolvedValue({ _id: new Types.ObjectId(), text: 'Word' }),
            findById: jest.fn().mockResolvedValue({
              _id: new Types.ObjectId(wordId),
              text: 'Word',
            }),
          },
        },
      ],
    }).compile();

    service = module.get(GameService);
    gameModel = module.get(getModelToken(Game.name));
    roomModel = module.get(getModelToken(Room.name));
    realtime = module.get(RoomRealtimeService);
    timers = module.get(TimerService);
    similarity = module.get(SimilarityService);
    words = module.get(WordsService);
  });

  afterEach(() => jest.clearAllMocks());

  const mockGetActiveGame = () => {
    roomModel.findById.mockReturnValue({
      lean: jest
        .fn()
        .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseRoom) }),
    });
    gameModel.findById.mockReturnValue({
      lean: jest
        .fn()
        .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseGame) }),
    });
  };

  describe('getGame', () => {
    it('should return game details successfully', async () => {
      mockGetActiveGame();
      gameModel.updateOne.mockResolvedValue({});

      const result = await service.getGame(roomId);
      expect(result.roomId).toBe(roomId);
      expect(result.currentRound).toBe(1);
    });
  });

  describe('startRound', () => {
    it('should start new round and emit', async () => {
      mockGetActiveGame();
      gameModel.findOneAndUpdate.mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({ ...baseGame, currentRound: 2 }),
        }),
      });

      const result = await service.startRound(roomId);
      expect(result.currentRound).toBe(2);
      expect(realtime.roundStarted).toHaveBeenCalled();
    });

    it('should throw if max rounds reached', async () => {
      const fullGame = { ...baseGame, currentRound: 5 };
      roomModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseRoom) }),
      });
      gameModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(fullGame) }),
      });

      await expect(service.startRound(roomId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('startTurn', () => {
    it('should start turn successfully', async () => {
      mockGetActiveGame();
      const result = await service.startTurn(roomId, teamId, 5);
      expect(result.teamId).toBe(teamId);
      expect(realtime.turnStarted).toHaveBeenCalled();
    });

    it('should throw if team has no players', async () => {
      const g = { ...baseGame, teams: [{ ...baseGame.teams[0], players: [] }] };
      roomModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseRoom) }),
      });
      gameModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(g) }),
      });

      await expect(service.startTurn(roomId, teamId, 5)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('endTurn', () => {
    it('should end the turn and emit', async () => {
      mockGetActiveGame();
      const result = await service.endTurn(roomId, teamId);
      expect(result.ok).toBe(true);
      expect(realtime.turnEnded).toHaveBeenCalled();
    });

    it('should throw if wrong team ends turn', async () => {
      const g = { ...baseGame, turn: { ...baseGame.turn, teamId: 'other' } };
      roomModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseRoom) }),
      });
      gameModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(g) }),
      });

      await expect(service.endTurn(roomId, teamId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('judgeGuess', () => {
    it('should handle correct guess and update score', async () => {
      mockGetActiveGame();
      similarity.isSimilar.mockReturnValue(true);
      gameModel.updateOne.mockResolvedValue({ matchedCount: 1 });
      gameModel.findById.mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(baseGame),
        }),
      });

      const result = await service.judgeGuess(roomId, {
        teamId,
        guessText: 'Word',
        wordText: '',
      });
      expect(result.result).toBe('correct');
      expect(realtime.wordResultSubmitted).toHaveBeenCalled();
    });

    it('should throw if no active word', async () => {
      const g = { ...baseGame, turn: { ...baseGame.turn, wordId: null } };
      roomModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(baseRoom) }),
      });
      gameModel.findById.mockReturnValue({
        lean: jest
          .fn()
          .mockReturnValue({ exec: jest.fn().mockResolvedValue(g) }),
      });

      await expect(
        service.judgeGuess(roomId, {
          teamId,
          guessText: 'x',
          wordText: '',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('submitResult', () => {
    it('should update score and emit', async () => {
      mockGetActiveGame();
      gameModel.updateOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ matchedCount: 1 }),
      });
      gameModel.findById.mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({
            teams: [{ _id: new Types.ObjectId(teamId), score: 3 }],
          }),
        }),
      });

      const result = await service.submitResult(roomId, teamId, 'correct');
      expect(result.teamId).toBe(teamId);
      expect(realtime.scoreUpdated).toHaveBeenCalled();
    });
  });

  describe('scoreboard', () => {
    it('should return sorted teams', async () => {
      mockGetActiveGame();
      const result = await service.scoreboard(roomId);
      expect(result.teams[0]).toHaveProperty('id');
    });
  });
});
