import {
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards';
import { ChatService } from './chat.service';
import { ChatMessageDto } from './dto/chat-message.dto';
import type { RequestWithUser } from '../auth/interfaces';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @UseGuards(JwtAuthGuard)
  @Get(':roomId/messages')
  @ApiOperation({ summary: 'Get room message history' })
  @ApiResponse({
    status: 200,
    description: 'List of all message history',
    type: [ChatMessageDto],
  })
  async getRoomMessages(
    @Param('roomId') roomId: string,
    @Req() req: RequestWithUser,
  ) {
    const user = req.user;

    if (!user || !user._id) {
      throw new UnauthorizedException('User not found in request');
    }

    try {
      const isMember = await this.chatService.isUserInRoom(user._id, roomId);

      if (!isMember) {
        throw new ForbiddenException(
          "You are not authorized to view this room's messages.",
        );
      }

      const messages = await this.chatService.getMessages(roomId);

      return { roomId, count: messages.length, messages };
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }
      throw new HttpException(
        'Unknown error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
