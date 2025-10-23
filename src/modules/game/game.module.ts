import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Game, GameSchema, Room, RoomSchema } from 'src/infra/database/schemas';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { GameStateStore } from './game.state';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Game.name, schema: GameSchema },
      { name: Room.name, schema: RoomSchema },
    ]),
  ],
  controllers: [GameController],
  providers: [GameService, GameStateStore],
  exports: [GameService],
})
export class GameModule {}
