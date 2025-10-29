import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Room, RoomDocument } from '../../infra/database/schemas/room.schema';
import { CreateRoomDto } from './dto/create-room.dto';
import { Game } from 'src/infra/database/schemas/game.schema';

@Injectable()
export class RoomService {
  constructor(
    @InjectModel(Room.name) private roomModel: Model<Room>,
    @InjectModel(Game.name) private gameModel: Model<Game>,
  ) {}

  async createRoom(createRoomDto: CreateRoomDto): Promise<Room> {
    const room = new this.roomModel(createRoomDto);
    return room.save();
  }

  async getAllRooms(): Promise<Room[]> {
    return this.roomModel.find().exec();
  }

  async getRoomById(id: string): Promise<Room> {
    const room = await this.roomModel
      .findById(id)
      .populate('members', 'username email avatarUrl')
      .populate('createdBy', 'username')
      .populate('teams.players', 'username email')
      .exec();
    if (!room) throw new NotFoundException(`Room with id ${id} not found`);

    return room;
  }

  async deleteRoom(id: string): Promise<void> {
    const result = await this.roomModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException(`Room with id ${id} not found`);
  }

  async joinRoom(roomId: string, userId: string): Promise<Room> {
    const room = await this.roomModel.findByIdAndUpdate(
      roomId,
      { $addToSet: { members: new Types.ObjectId(userId) } },
      { new: true },
    );

    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);

    return room;
  }

  async leaveRoom(roomId: string, userId: string): Promise<Room> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);

    room.members = room.members.filter((m) => m.toString() !== userId);

    room.teams.forEach((team) => {
      team.players = team.players.filter((p) => p._id.toString() !== userId);
    });

    return room.save();
  }

  async createTeam(roomId: string, name: string): Promise<Room> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);
    if (room.phase !== 'waiting')
      throw new BadRequestException('Cannot create team after game started');

    room.teams.push({ name, score: 0, players: [] });

    return room.save();
  }

  async deleteTeam(roomId: string, teamId: string): Promise<Room> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);
    if (room.phase !== 'waiting')
      throw new BadRequestException('Cannot delete team after game started');

    const initialCount = room.teams.length;
    room.teams = room.teams.filter((t) => t._id?.toString() !== teamId);

    if (room.teams.length === initialCount)
      throw new NotFoundException('Team not found');

    return room.save();
  }

  async assignUserToTeam(
    roomId: string,
    teamId: string,
    userId: string,
  ): Promise<Room> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);
    if (room.phase !== 'waiting')
      throw new BadRequestException('Cannot assign teams after game started');

    room.teams.forEach((t) => {
      t.players = t.players.filter((p) => p.toString() !== userId);
    });

    const team = room.teams.find((t) => t._id?.toString() === teamId);
    if (!team) throw new NotFoundException('Team not found');

    team.players.push(new Types.ObjectId(userId));

    return room.save();
  }

  async removeUserFromTeam(
    roomId: string,
    teamId: string,
    userId: string,
  ): Promise<Room> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);
    if (room.phase !== 'waiting')
      throw new BadRequestException('Cannot modify teams after game started');

    const team = room.teams.find((t) => t._id?.toString() === teamId);
    if (!team) throw new NotFoundException('Team not found');

    const beforeCount = team.players.length;
    team.players = team.players.filter((p) => p.toString() !== userId);

    if (team.players.length === beforeCount)
      throw new BadRequestException('User not in this team');

    return room.save();
  }

  async startRoom(roomId: string, maxRounds = 5): Promise<RoomDocument> {
    const room = await this.roomModel.findById(roomId).exec();
    if (!room) throw new NotFoundException(`Room with id ${roomId} not found`);
    if (room.phase !== 'waiting')
      throw new BadRequestException('Room already started');
    if (room.members.length < 2)
      throw new BadRequestException('Not enough players');

    const unassigned = room.members.filter(
      (m) => !room.teams.some((t) => t.players.some((p) => p.equals(m))),
    );
    if (unassigned.length > 0)
      throw new BadRequestException('All players must be assigned to teams');

    const teamsForGame = room.teams.map((t) => ({
      id: t._id,
      name: t.name,
      score: 0,
      players: t.players,
    }));

    const game = await this.gameModel.create({
      roomId: room._id,
      teams: teamsForGame,
      currentRound: 1,
      maxRounds,
      isFinished: false,
    });

    room.activeGameId = game._id;
    room.phase = 'inGame';
    await room.save();

    return room;
  }

  async getRoomByUserId(userId: string) {
    const room = await this.roomModel.findOne({
      members: new Types.ObjectId(userId),
      phase: { $ne: 'finished' },
    });

    return room;
  }

  async getRoomWithFullDetails(roomId: string): Promise<Room> {
    const room = await this.roomModel
      .findById(roomId)
      .populate('members', 'username email avatarUrl')
      .populate('createdBy', 'username')
      .populate('teams.players', 'username email')
      .lean()
      .exec();

    if (!room) throw new NotFoundException(`Room ${roomId} not found`);
    return room;
  }
}
