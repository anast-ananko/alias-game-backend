import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class LobbyGateway {
  @WebSocketServer() server: Server;

  @SubscribeMessage('lobby:join')
  handleJoin(
    @MessageBody() { roomId }: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(roomId);
    this.server.to(roomId).emit('lobby:user-joined', { socketId: client.id });
  }

  @SubscribeMessage('chat:send')
  handleChat(
    @MessageBody() { roomId, text }: { roomId: string; text: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.server
      .to(roomId)
      .emit('chat:new', { from: client.id, text, ts: Date.now() });
  }
}
