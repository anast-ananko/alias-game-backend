import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { WordsService } from './words.service';
import { CreateWordDto } from './dto/create-word.dto';
import { Types } from 'mongoose';

@Controller('words')
export class WordsController {
  constructor(private readonly wordsService: WordsService) {}

  @Get()
  async getAll(
    @Query('category') category?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    try {
      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.min(Math.max(1, Number(limit)), 100);

      const response = await this.wordsService.findAll(
        category,
        pageNum,
        limitNum,
      );

      return {
        items: response.items,
        pagination: {
          totalItems: response.total,
          currentPage: response.page,
          totalPages: response.pageSize,
        },
      };
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }
    }
  }

  @Post()
  async create(@Body() createWordDto: CreateWordDto) {
    try {
      const newWord = await this.wordsService.create(createWordDto);

      if (!newWord) {
        throw new BadRequestException('Word was not created');
      }

      return newWord;
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw new BadRequestException(error.message);
      }
    }
  }

  @Get('random/:gameId')
  async getRandom(
    @Param('gameId') gameId?: string,
    @Query('category') category?: string,
  ) {
    if (!gameId) {
      throw new BadRequestException('gameId query parameter is required');
    }

    try {
      const word = await this.wordsService.findRandom(gameId, category);
      return word;
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }
    }
  }

  @Get('categories')
  async getCategories() {
    const categories = await this.wordsService.findCategories();

    if (!categories) {
      throw new NotFoundException('Category found');
    }

    return { categories };
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid word ID');
    }

    const word = await this.wordsService.findById(id);

    if (!word) {
      throw new NotFoundException('Word not found');
    }
  }
}
