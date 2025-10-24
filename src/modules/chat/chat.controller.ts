import {
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Req,
  // UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ChatMessageDto } from './dto/chat-message.dto';
// import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // @UseGuards(AuthGuard('jwt'))
  @Get(':roomId/messages')
  @ApiOperation({ summary: 'Get room message history' })
  @ApiResponse({
    status: 200,
    description: 'List of all message history',
    type: [ChatMessageDto],
  })
  async getRoomMessages(@Param('roomId') roomId: string, @Req() req: Request) {
    // console.log(req);
    // const user = req.user;
    const user = { id: '68f697e843cbc48a30dc1c97' };

    try {
      const isMember = await this.chatService.isUserInRoom(user.id, roomId);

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
    }
  }
}
