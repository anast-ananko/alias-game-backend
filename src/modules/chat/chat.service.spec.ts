/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { getModelToken } from '@nestjs/mongoose';
import { RoomService } from '../room/room.service';
import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

const VALID_OBJECT_ID = new Types.ObjectId().toHexString();

const mockModel = () => ({
  findById: jest.fn(),
  find: jest.fn(),
  select: jest.fn(),
  sort: jest.fn(),
  populate: jest.fn(),
  lean: jest.fn(),
  exec: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateOne: jest.fn(),
});

describe('ChatService', () => {
  let service: ChatService;
  let chatModel: ReturnType<typeof mockModel>;
  let roomModel: ReturnType<typeof mockModel>;
  let userModel: ReturnType<typeof mockModel>;
  let roomService: jest.Mocked<RoomService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getModelToken('ChatMessage'), useFactory: mockModel },
        { provide: getModelToken('Room'), useFactory: mockModel },
        { provide: getModelToken('User'), useFactory: mockModel },
        {
          provide: RoomService,
          useValue: {
            getRoomById: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(ChatService);
    chatModel = module.get(getModelToken('ChatMessage'));
    roomModel = module.get(getModelToken('Room'));
    userModel = module.get(getModelToken('User'));
    roomService = module.get(RoomService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getMessageById', () => {
    it('should return message if found', async () => {
      const mockExec = jest.fn().mockResolvedValue({ _id: VALID_OBJECT_ID });

      chatModel.findById.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: mockExec,
      });

      const result = await service.getMessageById(VALID_OBJECT_ID);
      expect(chatModel.findById).toHaveBeenCalledWith(VALID_OBJECT_ID);
      expect(result).toEqual({ _id: VALID_OBJECT_ID });
    });

    it('should throw NotFoundException if message not found', async () => {
      const mockExec = jest.fn().mockResolvedValue(null);

      chatModel.findById.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: mockExec,
      });

      await expect(service.getMessageById(VALID_OBJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getMessages', () => {
    it('should return message history', async () => {
      const mockMessages = [{ _id: VALID_OBJECT_ID, content: 'hi' }];
      const mockExec = jest.fn().mockResolvedValue(mockMessages);

      chatModel.find.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: mockExec,
      });

      const result = await service.getMessages(VALID_OBJECT_ID);
      expect(chatModel.find).toHaveBeenCalledWith({
        room: new Types.ObjectId(VALID_OBJECT_ID),
      });
      expect(result).toEqual(mockMessages);
    });

    it('should throw NotFoundException if empty', async () => {
      const mockExec = jest.fn().mockResolvedValue([]);
      chatModel.find.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: mockExec,
      });

      await expect(service.getMessages(VALID_OBJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('isUserInRoom', () => {
    it('should throw NotFoundException if room missing', async () => {
      (roomService.getRoomById as jest.Mock).mockResolvedValue(null);

      await expect(
        service.isUserInRoom(VALID_OBJECT_ID, VALID_OBJECT_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return true if user is a member', async () => {
      const memberId = new Types.ObjectId();
      (roomService.getRoomById as jest.Mock).mockResolvedValue({
        members: [memberId],
      });

      const result = await service.isUserInRoom(
        memberId.toHexString(),
        VALID_OBJECT_ID,
      );
      expect(result).toBe(true);
    });

    it('should return false if user not a member', async () => {
      const memberId = new Types.ObjectId();
      (roomService.getRoomById as jest.Mock).mockResolvedValue({
        members: [memberId],
      });

      const result = await service.isUserInRoom(
        new Types.ObjectId().toHexString(),
        VALID_OBJECT_ID,
      );
      expect(result).toBe(false);
    });
  });
});
