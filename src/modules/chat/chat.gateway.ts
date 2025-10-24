import { Logger, Injectable } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
// import { JwtService } from '@nestjs/jwt';
import { SOCKET_EVENTS } from 'src/shared/types/socket-events';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { RoomService } from '../room/room.service';

interface AuthPayload {
  id: string;
  email: string;
}

interface AuthenticatedSocket extends Socket {
  handshake: Socket['handshake'] & {
    auth: {
      token?: string;
    };
  };
  data: {
    user?: AuthPayload;
  };
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private readonly chatService: ChatService,
    private readonly roomService: RoomService,
    // private readonly jwtService: JwtService,
  ) {}

  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  /**
   * Authenticate user when socket connects
   */
  async handleConnection(@ConnectedSocket() socket: AuthenticatedSocket) {
    try {
      // const token = socket.handshake.auth?.token;
      const token = socket.handshake.query?.token;

      if (!token) {
        throw new WsException('Missing auth token');
      }

      // const payload = this.jwtService.verify<AuthPayload>(token);
      // for testing
      const payload =
        token === 'YOUR_JWT_TOKEN'
          ? {
              id: '68f697e843cbc48a30dc1c97',
              email: 'johndoe@example.com',
            }
          : {
              id: '68f6995a43cbc48a30dc1c99',
              email: 'janedoe@example.com',
            };
      socket.data.user = payload;

      this.logger.log(`✅ User connected: ${payload.id}`);

      const room = await this.roomService.getRoomByUserId(payload.id);

      if (room) {
        await socket.join(room._id.toString());
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);

      this.logger.warn(`❌ Unauthorized socket connection: ${message}`);
      socket.disconnect(true);
    }
  }

  handleDisconnect(@ConnectedSocket() socket: AuthenticatedSocket): void {
    const userId = socket.data?.user?.id ?? 'unknown';
    this.logger.log(`🔌 User disconnected: ${userId}`);
  }

  @SubscribeMessage(SOCKET_EVENTS['CHAT_NEW_MESSAGE'])
  async onMessage(
    @MessageBody() createMessageDto: CreateMessageDto,
    @ConnectedSocket() socket: AuthenticatedSocket,
  ) {
    const user = socket.data.user;
    if (!user) throw new WsException('Unauthorized');

    const isMember = await this.chatService.isUserInRoom(
      user.id,
      createMessageDto.roomId,
    );
    if (!isMember) {
      throw new WsException(
        'You are not allowed to send messages to this room',
      );
    }

    const message = await this.chatService.createMessage({
      ...createMessageDto,
      userId: user.id,
    });

    // Send to the specific room only
    this.server
      .to(createMessageDto.roomId)
      .emit(SOCKET_EVENTS['CHAT_MESSAGE'], {
        content: message.content,
        userId: user.id,
        timestamp: new Date().toISOString(),
      });
  }
}
