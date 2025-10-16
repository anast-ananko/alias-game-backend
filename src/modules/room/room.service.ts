import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Lobby } from './schemas/lobby.schema';
import { CreateLobbyDto } from './dto/create-room.dto';

@Injectable()
export class LobbyService {
  constructor(@InjectModel(Lobby.name) private lobbyModel: Model<Lobby>) {}

  async createLobby(createLobbyDto: CreateLobbyDto): Promise<Lobby> {
    const lobby = new this.lobbyModel(createLobbyDto);
    return lobby.save();
  }

  async getAllLobbies(): Promise<Lobby[]> {
    return this.lobbyModel.find().populate(['players', 'teams']).exec();
  }

  async getLobbyById(id: string): Promise<Lobby> {
    const lobby = await this.lobbyModel
      .findById(id)
      .populate(['players', 'teams'])
      .exec();
    if (!lobby) throw new NotFoundException(`Lobby with id ${id} not found`);
    return lobby;
  }

  async deleteLobby(id: string): Promise<void> {
    const lobby = await this.lobbyModel.findByIdAndDelete(id).exec();
    if (!lobby) throw new NotFoundException(`Lobby with id ${id} not found`);
  }
}
