import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Game, GameSchema, Room, RoomSchema } from 'src/infra/database/schemas';
import { GameController } from './game.controller';
import { GameService } from './game.service';
// import { GameStateStore } from './game.state';
import { RoomModule } from '../room/room.module'; // for RoomRealtimeService
import { TimerService } from './timer.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Game.name, schema: GameSchema },
      { name: Room.name, schema: RoomSchema },
    ]),
    forwardRef(() => RoomModule),
  ],
  controllers: [GameController],
  providers: [GameService, TimerService],
  exports: [GameService],
})
export class GameModule {}
