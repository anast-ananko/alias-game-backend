import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { LobbyService } from './room.service';
import { LobbyController } from './room.controller';
import { Lobby, LobbySchema } from './schemas/lobby.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Lobby.name, schema: LobbySchema }]),
  ],
  providers: [LobbyService],
  controllers: [LobbyController],
  exports: [LobbyService],
})
export class LobbyModule {}
