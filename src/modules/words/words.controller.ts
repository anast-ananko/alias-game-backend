import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { WordsService } from './words.service';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '../auth/guards';
import {
  CategoriesResponseDto,
  CreateWordDto,
  WordResponseDto,
  WordsPaginatedResponseDto,
} from './dto';

@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiTags('Words')
@Controller('words')
export class WordsController {
  constructor(private readonly wordsService: WordsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get paginated list of words (optionally filtered by category)',
  })
  @ApiQuery({
    name: 'category',
    required: false,
    type: String,
    description: 'Filter by category name',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'List of words with pagination',
    type: WordsPaginatedResponseDto,
  })
  async getAll(
    @Query('category') category?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ): Promise<WordsPaginatedResponseDto> {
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
  }

  @Post()
  @ApiOperation({ summary: 'Create a new word' })
  @ApiCreatedResponse({
    description: 'Word created successfully',
    type: WordResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Word already exists or validation failed',
  })
  async create(@Body() createWordDto: CreateWordDto): Promise<WordResponseDto> {
    const newWord = await this.wordsService.create(createWordDto);

    if (!newWord) {
      throw new BadRequestException('Word has not been created');
    }

    return newWord;
  }

  @Get('random/:gameId')
  @ApiOperation({ summary: 'Get a random unused word for a given game' })
  @ApiQuery({
    name: 'category',
    required: false,
    type: String,
    description: 'Optional category filter',
  })
  @ApiResponse({
    status: 200,
    description: 'Random word returned successfully',
    type: WordResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid game ID' })
  @ApiResponse({ status: 404, description: 'Game or words not found' })
  async getRandom(
    @Param('gameId') gameId: string,
    @Query('category') category?: string,
  ): Promise<WordResponseDto> {
    if (!Types.ObjectId.isValid(gameId)) {
      throw new BadRequestException('Invalid game ID');
    }

    const word = await this.wordsService.findRandom(gameId, category);
    return word;
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all available word categories' })
  @ApiResponse({
    status: 200,
    description: 'List of available categories',
    type: CategoriesResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No categories found' })
  async getCategories(): Promise<CategoriesResponseDto> {
    const categories = await this.wordsService.findCategories();

    if (!categories) {
      throw new NotFoundException('No categories found');
    }

    return { categories };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a word by its ID' })
  @ApiResponse({
    status: 200,
    description: 'Word found successfully',
    type: WordResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid word ID' })
  @ApiResponse({ status: 404, description: 'Word not found' })
  async getById(@Param('id') id: string): Promise<WordResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid word ID');
    }

    const word = await this.wordsService.findById(id);

    if (!word) throw new NotFoundException('Word not found');

    return word;
  }
}
