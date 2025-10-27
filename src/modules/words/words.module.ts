import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Game, GameSchema, Word, WordSchema } from 'src/infra/database/schemas';
import { WordsService } from './words.service';
import { WordsController } from './words.controller';
import { SimilarityService } from './similarity.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Word.name, schema: WordSchema },
      { name: Game.name, schema: GameSchema },
    ]),
  ],
  providers: [WordsService, SimilarityService],
  controllers: [WordsController],
  exports: [WordsService, SimilarityService],
})
export class WordsModule {}
