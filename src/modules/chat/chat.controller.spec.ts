/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';

describe('ChatController', () => {
  let controller: ChatController;
  let chatService: jest.Mocked<ChatService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: {
            isUserInRoom: jest.fn(),
            getMessages: jest.fn(),
          },
        },
      ],
    })
      // Mock out JWT guard for unit testing
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(ChatController);
    chatService = module.get(ChatService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getRoomMessages', () => {
    const roomId = 'room123';
    const mockUser = { _id: 'user123', role: 'user' };
    const mockMessages = [
      { _id: 'm1', content: 'hello' },
      { _id: 'm2', content: 'world' },
    ];

    it('should throw UnauthorizedException if user missing in request', async () => {
      const req = { user: null } as any;

      await expect(controller.getRoomMessages(roomId, req)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should return messages successfully if authorized', async () => {
      (chatService.isUserInRoom as jest.Mock).mockResolvedValue(true);
      (chatService.getMessages as jest.Mock).mockResolvedValue(mockMessages);

      const req = { user: mockUser } as any;
      const result = await controller.getRoomMessages(roomId, req);

      expect(chatService.isUserInRoom).toHaveBeenCalledWith(
        'user123',
        'room123',
      );
      expect(chatService.getMessages).toHaveBeenCalledWith('room123');
      expect(result).toEqual({
        roomId: 'room123',
        count: 2,
        messages: mockMessages,
      });
    });

    it('should wrap thrown service error in HttpException', async () => {
      (chatService.isUserInRoom as jest.Mock).mockImplementation(() => {
        throw new Error('Database error');
      });

      const req = { user: mockUser } as any;

      await expect(controller.getRoomMessages(roomId, req)).rejects.toThrow(
        HttpException,
      );

      await expect(
        controller.getRoomMessages(roomId, req),
      ).rejects.toMatchObject({
        message: 'Database error',
        status: HttpStatus.BAD_REQUEST,
      });
    });
  });
});
