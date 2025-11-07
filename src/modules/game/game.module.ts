import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Game, GameSchema, Room, RoomSchema } from 'src/infra/database/schemas';
import { GameController } from './game.controller';
import { GameService } from './game.service';
// import { GameStateStore } from './game.state';
import { RoomModule } from '../room/room.module'; // for RoomRealtimeService
import { TimerService } from './timer.service';
import { SimilarityService } from '../words/similarity.service';
import { WordsModule } from '../words/words.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Game.name, schema: GameSchema },
      { name: Room.name, schema: RoomSchema },
    ]),
    WordsModule,
    forwardRef(() => RoomModule),
  ],
  controllers: [GameController],
  providers: [GameService, TimerService, SimilarityService],
  exports: [GameService],
})
export class GameModule {}
