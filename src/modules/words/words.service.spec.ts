/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { WordsService } from './words.service';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException, ConflictException } from '@nestjs/common';

const mockModel = () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
  countDocuments: jest.fn(),
  distinct: jest.fn(),
  skip: jest.fn(),
  limit: jest.fn(),
  select: jest.fn(),
  lean: jest.fn(),
  exec: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
});

describe('WordsService', () => {
  let service: WordsService;
  let wordModel: ReturnType<typeof mockModel>;
  let gameModel: ReturnType<typeof mockModel>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WordsService,
        { provide: getModelToken('Word'), useFactory: mockModel },
        { provide: getModelToken('Game'), useFactory: mockModel },
      ],
    }).compile();

    service = module.get(WordsService);
    wordModel = module.get(getModelToken('Word'));
    gameModel = module.get(getModelToken('Game'));
  });

  afterEach(() => jest.clearAllMocks());

  // -------------------------------------------------------------------
  describe('findAll', () => {
    it('should return paginated list of words', async () => {
      const mockWords = [{ _id: '1', text: 'Dog', category: 'animals' }];

      wordModel.find.mockReturnValue({
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockWords),
      });
      wordModel.countDocuments.mockResolvedValue(1);

      const result = await service.findAll('animals', 1, 10);

      expect(wordModel.find).toHaveBeenCalledWith({ category: 'animals' });
      expect(result.items).toEqual(mockWords);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(1);
    });
  });

  // -------------------------------------------------------------------
  describe('findById', () => {
    it('should return a word by id', async () => {
      const mockWord = { _id: '1', text: 'Cat', category: 'animals' };

      wordModel.findById.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockWord),
      });

      const result = await service.findById('1');
      expect(result).toEqual(mockWord);
      expect(wordModel.findById).toHaveBeenCalledWith('1');
    });
  });

  // -------------------------------------------------------------------
  describe('create', () => {
    it('should throw ConflictException if word already exists', async () => {
      wordModel.findOne.mockResolvedValue({ text: 'Dog' });

      await expect(
        service.create({ text: 'Dog', category: 'animals' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create and return a new word', async () => {
      wordModel.findOne.mockResolvedValue(null);

      const save = jest.fn().mockResolvedValue({});
      const mockCreated = { _id: '123', save };
      const mockFound = { _id: '123', text: 'Tiger', category: 'animals' };

      // simulate new this.wordModel() returning a "document" with save()
      (wordModel as any).mockImplementation = jest
        .fn()
        .mockReturnValue(mockCreated);

      wordModel.findById.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockFound),
      });

      const serviceInstance = new WordsService(
        function MockWordModel() {
          return mockCreated;
        } as any,
        gameModel as any,
      );
      (serviceInstance as any).wordModel.findOne = jest
        .fn()
        .mockResolvedValue(null);
      (serviceInstance as any).wordModel.findById = wordModel.findById;

      const result = await serviceInstance.create({
        text: 'Tiger',
        category: 'animals',
      });

      expect(result).toEqual(mockFound);
    });
  });

  // -------------------------------------------------------------------
  describe('findRandom', () => {
    it('should throw NotFoundException if game not found', async () => {
      gameModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findRandom('123')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return a random word and update game.usedWords', async () => {
      const mockGame = { _id: 'g1', usedWords: [], save: jest.fn() };
      const mockWord = { _id: 'w1', text: 'Fox', category: 'animals' };

      gameModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockGame),
      });
      wordModel.countDocuments.mockResolvedValue(1);
      wordModel.findOne.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockWord),
      });

      const result = await service.findRandom('g1');

      expect(result).toEqual(mockWord);
      expect(mockGame.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if no words available', async () => {
      const mockGame = { _id: 'g1', usedWords: [], save: jest.fn() };

      gameModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockGame),
      });
      wordModel.countDocuments.mockResolvedValue(0);

      await expect(service.findRandom('g1')).rejects.toThrow(NotFoundException);
    });
  });

  // -------------------------------------------------------------------
  describe('findCategories', () => {
    it('should return sorted list of categories', async () => {
      wordModel.distinct.mockReturnValue({
        exec: jest.fn().mockResolvedValue(['z', 'a']),
      });

      const result = await service.findCategories();
      expect(result).toEqual(['a', 'z']);
    });
  });
});
