/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { WordsController } from './words.controller';
import { WordsService } from './words.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CreateWordDto } from './dto/create-word.dto';

describe('WordsController', () => {
  let controller: WordsController;
  let wordsService: jest.Mocked<WordsService>;

  const mockWord = { _id: '1', text: 'Elephant', category: 'animals' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WordsController],
      providers: [
        {
          provide: WordsService,
          useValue: {
            findAll: jest.fn(),
            create: jest.fn(),
            findRandom: jest.fn(),
            findCategories: jest.fn(),
            findById: jest.fn(),
          },
        },
      ],
    })
      // Disable JwtAuthGuard for unit tests
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(WordsController);
    wordsService = module.get(WordsService);
  });

  afterEach(() => jest.clearAllMocks());

  // -------------------------------------------------------------
  describe('getAll', () => {
    it('should return paginated words successfully', async () => {
      const serviceResponse = {
        total: 5,
        page: 1,
        pageSize: 1,
        items: [mockWord],
      };

      (wordsService.findAll as jest.Mock).mockResolvedValue(serviceResponse);

      const result = await controller.getAll('animals', '1', '10');

      expect(wordsService.findAll).toHaveBeenCalledWith('animals', 1, 10);
      expect(result).toEqual({
        items: serviceResponse.items,
        pagination: {
          totalItems: 5,
          currentPage: 1,
          totalPages: 1,
        },
      });
    });
  });

  // -------------------------------------------------------------
  describe('create', () => {
    it('should create a new word successfully', async () => {
      const dto: CreateWordDto = { text: 'Tiger', category: 'animals' };
      const created = { _id: '2', ...dto };

      (wordsService.create as jest.Mock).mockResolvedValue(created);

      const result = await controller.create(dto);

      expect(wordsService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(created);
    });

    it('should throw BadRequestException if word not created', async () => {
      (wordsService.create as jest.Mock).mockResolvedValue(null);

      await expect(
        controller.create({ text: 'Bear', category: 'animals' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // -------------------------------------------------------------
  describe('getRandom', () => {
    it('should throw BadRequestException for invalid ObjectId', async () => {
      await expect(controller.getRandom('invalid-id')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should return a random word successfully', async () => {
      const word = { _id: '3', text: 'Lion', category: 'animals' };
      (wordsService.findRandom as jest.Mock).mockResolvedValue(word);

      const result = await controller.getRandom(
        new Types.ObjectId().toString(),
      );

      expect(result).toEqual(word);
    });
  });

  // -------------------------------------------------------------
  describe('getCategories', () => {
    it('should return sorted categories', async () => {
      const categories = ['animals', 'fruits'];
      (wordsService.findCategories as jest.Mock).mockResolvedValue(categories);

      const result = await controller.getCategories();

      expect(result).toEqual({ categories });
    });

    it('should throw NotFoundException if no categories', async () => {
      (wordsService.findCategories as jest.Mock).mockResolvedValue(null);

      await expect(controller.getCategories()).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // -------------------------------------------------------------
  describe('getById', () => {
    it('should throw BadRequestException for invalid ID', async () => {
      await expect(controller.getById('invalid')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should return word if found', async () => {
      (wordsService.findById as jest.Mock).mockResolvedValue(mockWord);

      const validId = new Types.ObjectId().toString();
      const result = await controller.getById(validId);

      expect(wordsService.findById).toHaveBeenCalledWith(validId);
      expect(result).toEqual(mockWord);
    });

    it('should throw NotFoundException if not found', async () => {
      (wordsService.findById as jest.Mock).mockResolvedValue(null);

      const validId = new Types.ObjectId().toString();
      await expect(controller.getById(validId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
