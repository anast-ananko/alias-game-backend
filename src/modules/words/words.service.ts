import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Word, WordDocument } from 'src/infra/database/schemas/word.schema';
import { Game, GameDocument } from 'src/infra/database/schemas/game.schema';
import { CreateWordDto } from './dto/create-word.dto';

@Injectable()
export class WordsService {
  constructor(
    @InjectModel(Word.name) private readonly wordModel: Model<WordDocument>,
    @InjectModel(Game.name) private readonly gameModel: Model<GameDocument>,
  ) {}

  async findAll(category?: string, page = 1, limit = 20) {
    const query = category ? { category: category.trim().toLowerCase() } : {};

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.wordModel.find(query).skip(skip).limit(limit).lean(),
      this.wordModel.countDocuments(query),
    ]);

    return {
      total,
      page,
      pageSize: Math.ceil(total / limit),
      items,
    };
  }

  findById(id: string) {
    return this.wordModel
      .findById(id)
      .select('_id text category')
      .lean()
      .exec();
  }

  async create(createWordDto: CreateWordDto) {
    const existing = await this.wordModel.findOne({ text: createWordDto.text });
    if (existing) throw new ConflictException('Word already exists');

    const created = new this.wordModel(createWordDto);
    await created.save();

    return this.wordModel
      .findById(created._id)
      .select('_id text category')
      .lean()
      .exec();
  }

  // Uses Game model to read/update usedWords (no GameService)
  async findRandom(gameId: string, category?: string) {
    const game = await this.gameModel.findById(gameId).exec();

    if (!game) throw new NotFoundException('Game not found');

    const filter: FilterQuery<Word> = { _id: { $nin: game.usedWords } };
    if (category) filter.category = category;

    const count = await this.wordModel.countDocuments(filter);

    if (count === 0) {
      throw new NotFoundException('No unused words available');
    }

    const randomIndex = Math.floor(Math.random() * count);
    const word = await this.wordModel
      .findOne(filter)
      .select('_id text category')
      .skip(randomIndex)
      .exec();

    if (!word) {
      throw new NotFoundException('Word not found');
    }

    game.usedWords.push(word._id);
    await game.save();

    return word;
  }

  async findCategories() {
    const categories = await this.wordModel.distinct('category').exec();
    categories.sort((a, b) => a.localeCompare(b));

    return categories;
  }
}
