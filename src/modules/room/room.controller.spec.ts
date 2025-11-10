/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { RoomController } from './room.controller';
import { RoomService } from './room.service';
import { NotFoundException } from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';

describe('RoomController', () => {
  let controller: RoomController;
  let service: jest.Mocked<RoomService>;

  const mockRoom = { _id: '1', name: 'Test Room' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomController],
      providers: [
        {
          provide: RoomService,
          useValue: {
            createRoom: jest.fn(),
            getAllRooms: jest.fn(),
            getRoomById: jest.fn(),
            deleteRoom: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(RoomController);
    service = module.get(RoomService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should call RoomService.createRoom and return room', async () => {
      const dto: CreateRoomDto = { name: 'Room1' } as any;
      service.createRoom.mockResolvedValue(mockRoom as any);

      const result = await controller.create(dto);

      expect(service.createRoom).toHaveBeenCalledWith(dto);
      expect(result).toEqual(mockRoom);
    });
  });

  describe('findAll', () => {
    it('should return all rooms', async () => {
      const rooms = [mockRoom];
      service.getAllRooms.mockResolvedValue(rooms as any);

      const result = await controller.findAll();

      expect(service.getAllRooms).toHaveBeenCalled();
      expect(result).toEqual(rooms);
    });
  });

  describe('findOne', () => {
    it('should return one room by ID', async () => {
      service.getRoomById.mockResolvedValue(mockRoom as any);

      const result = await controller.findOne('1');

      expect(service.getRoomById).toHaveBeenCalledWith('1');
      expect(result).toEqual(mockRoom);
    });

    it('should throw NotFoundException if service throws', async () => {
      service.getRoomById.mockRejectedValue(new NotFoundException());

      await expect(controller.findOne('999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should call deleteRoom and return no content', async () => {
      service.deleteRoom.mockResolvedValue(undefined);

      await controller.remove('1');

      expect(service.deleteRoom).toHaveBeenCalledWith('1');
    });

    it('should throw if deleteRoom throws', async () => {
      service.deleteRoom.mockRejectedValue(
        new NotFoundException('Room not found'),
      );

      await expect(controller.remove('999')).rejects.toThrow(NotFoundException);
    });
  });
});
