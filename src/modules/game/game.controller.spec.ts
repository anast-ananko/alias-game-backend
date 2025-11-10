/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { StartTurnDto } from './dto/start-turn.dto';
import { SubmitResultDto } from './dto/submit-result.dto';
import { GuessDto } from './dto/guess.dto';

describe('GameController', () => {
  let controller: GameController;
  let service: jest.Mocked<GameService>;

  const roomId = 'room123';
  const teamId = 'team123';

  const mockGameResponse = { gameId: 'game123', currentRound: 1 };
  const mockRoundResponse = { roomId, currentRound: 2 };
  const mockTurnResponse = {
    teamId,
    round: 1,
    endsAt: new Date().toISOString(),
  };
  const mockGuessResponse = { result: 'correct', delta: 1 };
  const mockSubmitResponse = { roomId, teamId, delta: 1, newScore: 10 };
  const mockScoreboardResponse = { roomId, teams: [{ id: teamId, score: 5 }] };
  const mockEndResponse = { finalScores: { [teamId]: 10 } };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GameController],
      providers: [
        {
          provide: GameService,
          useValue: {
            getGame: jest.fn().mockResolvedValue(mockGameResponse),
            startRound: jest.fn().mockResolvedValue(mockRoundResponse),
            startTurn: jest.fn().mockResolvedValue(mockTurnResponse),
            endTurn: jest.fn().mockResolvedValue({ ok: true }),
            judgeGuess: jest.fn().mockResolvedValue(mockGuessResponse),
            submitResult: jest.fn().mockResolvedValue(mockSubmitResponse),
            scoreboard: jest.fn().mockResolvedValue(mockScoreboardResponse),
            endGame: jest.fn().mockResolvedValue(mockEndResponse),
          },
        },
      ],
    }).compile();

    controller = module.get(GameController);
    service = module.get(GameService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getGame', () => {
    it('should call gameService.getGame and return data', async () => {
      const result = await controller.getGame(roomId);

      expect(service.getGame).toHaveBeenCalledWith(roomId);
      expect(result).toEqual(mockGameResponse);
    });
  });

  describe('startRound', () => {
    it('should call gameService.startRound and return data', async () => {
      const result = await controller.startRound(roomId);

      expect(service.startRound).toHaveBeenCalledWith(roomId);
      expect(result).toEqual(mockRoundResponse);
    });
  });

  describe('startTurn', () => {
    it('should call gameService.startTurn with correct params', async () => {
      const dto: StartTurnDto = { teamId, durationSeconds: 10 };
      const result = await controller.startTurn(roomId, dto);

      expect(service.startTurn).toHaveBeenCalledWith(roomId, teamId, 10);
      expect(result).toEqual(mockTurnResponse);
    });
  });

  describe('endTurn', () => {
    it('should call gameService.endTurn', async () => {
      const result = await controller.endTurn(roomId, teamId);

      expect(service.endTurn).toHaveBeenCalledWith(roomId, teamId);
      expect(result).toEqual({ ok: true });
    });
  });

  describe('judge', () => {
    it('should call gameService.judgeGuess with dto', async () => {
      const dto: GuessDto = {
        teamId,
        guessText: 'apple',
        wordText: '',
      };
      const result = await controller.judge(roomId, dto);

      expect(service.judgeGuess).toHaveBeenCalledWith(roomId, dto);
      expect(result).toEqual(mockGuessResponse);
    });
  });

  describe('submit', () => {
    it('should call gameService.submitResult', async () => {
      const dto: SubmitResultDto = { teamId, result: 'correct' };
      const result = await controller.submit(roomId, dto);

      expect(service.submitResult).toHaveBeenCalledWith(
        roomId,
        teamId,
        'correct',
      );
      expect(result).toEqual(mockSubmitResponse);
    });
  });

  describe('scoreboard', () => {
    it('should call gameService.scoreboard', async () => {
      const result = await controller.scoreboard(roomId);

      expect(service.scoreboard).toHaveBeenCalledWith(roomId);
      expect(result).toEqual(mockScoreboardResponse);
    });
  });

  describe('end', () => {
    it('should call gameService.endGame', async () => {
      const result = await controller.end(roomId);

      expect(service.endGame).toHaveBeenCalledWith(roomId);
      expect(result).toEqual(mockEndResponse);
    });
  });
});
