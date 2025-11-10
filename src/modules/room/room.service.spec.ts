import { Test, TestingModule } from '@nestjs/testing';
import { RoomService } from './room.service';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { Room } from 'src/infra/database/schemas/room.schema';
import { Game } from 'src/infra/database/schemas/game.schema';

const VALID_ID = new Types.ObjectId().toHexString();

const mockRoomModel = () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  exec: jest.fn(),
});

const mockGameModel = () => ({
  create: jest.fn(),
});

describe('RoomService', () => {
  let service: RoomService;
  let roomModel: ReturnType<typeof mockRoomModel>;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let gameModel: ReturnType<typeof mockGameModel>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomService,
        { provide: getModelToken(Room.name), useFactory: mockRoomModel },
        { provide: getModelToken(Game.name), useFactory: mockGameModel },
      ],
    }).compile();

    service = module.get(RoomService);
    roomModel = module.get(getModelToken(Room.name));
    gameModel = module.get(getModelToken(Game.name));
  });

  afterEach(() => jest.clearAllMocks());

  it('should return all rooms', async () => {
    const mockRooms = [{ _id: VALID_ID, name: 'TestRoom' }];
    roomModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRooms),
    });

    const result = await service.getAllRooms();
    expect(result).toEqual(mockRooms);
  });

  describe('getRoomById', () => {
    it('should return a populated room', async () => {
      const mockRoom = { _id: VALID_ID, name: 'Room1' };
      roomModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockRoom),
      });

      const result = await service.getRoomById(VALID_ID);
      expect(result).toEqual(mockRoom);
    });

    it('should throw NotFoundException if not found', async () => {
      roomModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getRoomById(VALID_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteRoom', () => {
    it('should delete a room', async () => {
      roomModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: VALID_ID }),
      });

      await service.deleteRoom(VALID_ID);
      expect(roomModel.findByIdAndDelete).toHaveBeenCalledWith(VALID_ID);
    });

    it('should throw NotFoundException if not found', async () => {
      roomModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.deleteRoom(VALID_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  it('should add user to room members', async () => {
    const mockRoom = { _id: VALID_ID, members: [] };
    roomModel.findByIdAndUpdate.mockResolvedValue(mockRoom);

    const result = await service.joinRoom(VALID_ID, VALID_ID);
    expect(result).toEqual(mockRoom);
  });

  it('should throw NotFoundException if room missing in joinRoom', async () => {
    roomModel.findByIdAndUpdate.mockResolvedValue(null);

    await expect(service.joinRoom(VALID_ID, VALID_ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should remove user from room and teams', async () => {
    const userId = new Types.ObjectId().toHexString();
    const mockRoom = {
      members: [new Types.ObjectId(userId)],
      teams: [
        { players: [{ _id: new Types.ObjectId(userId) }] },
        { players: [] },
      ],
      save: jest.fn().mockResolvedValue({ success: true }),
    };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    const result = await service.leaveRoom(VALID_ID, userId);
    expect(result).toEqual({ success: true });
  });

  it('should throw NotFoundException if room not found on leaveRoom', async () => {
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.leaveRoom(VALID_ID, VALID_ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should create a team when phase is waiting', async () => {
    const mockRoom = {
      phase: 'waiting',
      teams: [],
      save: jest.fn().mockResolvedValue({ success: true }),
    };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    const result = await service.createTeam(VALID_ID, 'Team1');
    expect(result).toEqual({ success: true });
  });

  it('should throw BadRequestException if game started', async () => {
    const mockRoom = { phase: 'inGame' };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    await expect(service.createTeam(VALID_ID, 'Team1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should delete team successfully', async () => {
    const teamId = new Types.ObjectId().toHexString();
    const mockRoom = {
      phase: 'waiting',
      teams: [{ _id: new Types.ObjectId(teamId) }],
      save: jest.fn().mockResolvedValue({ success: true }),
    };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    const result = await service.deleteTeam(VALID_ID, teamId);
    expect(result).toEqual({ success: true });
  });

  it('should throw NotFoundException if room missing on deleteTeam', async () => {
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.deleteTeam(VALID_ID, VALID_ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should assign user to a team successfully', async () => {
    const userId = new Types.ObjectId().toHexString();
    const teamId = new Types.ObjectId().toHexString();
    const mockRoom = {
      phase: 'waiting',
      teams: [{ _id: new Types.ObjectId(teamId), players: [] }],
      save: jest.fn().mockResolvedValue({ success: true }),
    };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    const result = await service.assignUserToTeam(VALID_ID, teamId, userId);
    expect(result).toEqual({ success: true });
  });

  it('should throw NotFoundException if team not found', async () => {
    const mockRoom = { phase: 'waiting', teams: [], save: jest.fn() };
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(mockRoom),
    });

    await expect(
      service.assignUserToTeam(VALID_ID, VALID_ID, VALID_ID),
    ).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if room not found on startRoom', async () => {
    roomModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.startRoom(VALID_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});
