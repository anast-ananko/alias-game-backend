import { Module } from '@nestjs/common';
import { WordsService } from './words.service';

@Module({
  providers: [WordsService],
})
export class WordsModule {}
