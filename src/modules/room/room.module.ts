import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { RoomService } from './room.service';
import { RoomController } from './room.controller';
import { Room, RoomSchema } from '../../infra/database/schemas/room.schema';
import { RoomGateway } from './room.gateway';
import { Game, GameSchema } from '../../infra/database/schemas/game.schema';
import { RoomRealtimeService } from './room-realtime.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Room.name, schema: RoomSchema },
      { name: Game.name, schema: GameSchema },
    ]),
  ],
  providers: [RoomService, RoomGateway, RoomRealtimeService],
  controllers: [RoomController],
  exports: [RoomService, RoomRealtimeService],
})
export class RoomModule {}
