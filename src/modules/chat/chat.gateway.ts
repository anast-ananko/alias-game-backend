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
import { JwtService } from '@nestjs/jwt';
import { SOCKET_EVENTS } from 'src/shared/types/socket-events';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { RoomService } from '../room/room.service';
import { JwtPayload } from '../auth/interfaces';
import { InjectModel } from '@nestjs/mongoose';
import { User } from 'src/infra/database/schemas';
import { Model } from 'mongoose';

interface AuthenticatedSocket extends Socket {
  handshake: Socket['handshake'] & {
    auth: {
      token?: string;
    };
  };
  data: {
    user?: JwtPayload;
  };
}

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket'],
})
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
    private readonly chatService: ChatService,
    private readonly roomService: RoomService,
    private readonly jwtService: JwtService,
  ) {}

  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  /**
   * Authenticate user when socket connects
   */
  async handleConnection(@ConnectedSocket() socket: AuthenticatedSocket) {
    try {
      const token = socket.handshake.query?.token as string;

      if (!token) {
        throw new WsException('Missing auth token');
      }

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);

      // Attach user to socket
      socket.data.user = payload;

      this.logger.log(`✅ User connected: ${payload.sub}`);

      const room = await this.roomService.getRoomByUserId(payload.sub);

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
    const userId = socket.data?.user?.sub ?? 'unknown';
    this.logger.log(`🔌 User disconnected: ${userId}`);
  }

  @SubscribeMessage(SOCKET_EVENTS['CHAT_NEW_MESSAGE'])
  async onMessage(
    @MessageBody() createMessageDto: CreateMessageDto,
    @ConnectedSocket() socket: AuthenticatedSocket,
  ) {
    const userPayload = socket.data.user;
    if (!userPayload) throw new WsException('Unauthorized');

    // ✅ Check if user is a member of the room
    const isMember = await this.chatService.isUserInRoom(
      userPayload.sub,
      createMessageDto.roomId,
    );
    if (!isMember) {
      throw new WsException(
        'You are not allowed to send messages to this room',
      );
    }

    // ✅ Create the message
    const message = await this.chatService.createMessage({
      ...createMessageDto,
      userId: userPayload.sub,
    });

    const fullUser = await this.userModel.findById(userPayload.sub);

    if (!fullUser) {
      throw new WsException('User not found');
    }

    this.server
      .to(createMessageDto.roomId)
      .emit(SOCKET_EVENTS['CHAT_MESSAGE'], {
        content: message.content,
        user: {
          _id: String(fullUser._id),
          username: fullUser.username,
          avatarUrl: fullUser.avatarUrl,
          role: fullUser.role,
        },
        createdAt: new Date().toISOString(),
      });
  }
}
