import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseFilters } from '@nestjs/common';

import { RoomService } from './room.service';
import { JoinRoomDto } from './dto/join-room.dto';
import { LeaveRoomDto } from './dto/leave-room.dto';
import { CreateTeamDto } from './dto/create-team.dto';
import { DeleteTeamDto } from './dto/delete-team.dto';
import { AssignUserToTeamDto } from './dto/assign-user-to-team.dto';
import { RemoveUserFromTeamDto } from './dto/remove-user-from-team.dto';
import { StartRoomDto } from './dto/start-room.dto';
import { SOCKET_EVENTS } from '../../shared/socket/socket-events';
import { WebSocketExceptionsFilter } from '../../common/filters/ws-global-exception.filter';
import { RoomRealtimeService } from './room-realtime.service';

@WebSocketGateway({ cors: true })
@UseFilters(new WebSocketExceptionsFilter())
export class RoomGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;

  constructor(
    private readonly roomService: RoomService,
    private readonly realtime: RoomRealtimeService,
  ) {}

  afterInit() {
    this.realtime.setServer(this.server);
    console.log('RoomGateway initialized');
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(SOCKET_EVENTS.ROOM_JOIN)
  async handleJoin(
    @MessageBody() dto: JoinRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    await this.roomService.joinRoom(dto.roomId, dto.userId);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    await client.join(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_MEMBERS_UPDATE, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.ROOM_LEAVE)
  async handleLeave(@MessageBody() dto: LeaveRoomDto) {
    await this.roomService.leaveRoom(dto.roomId, dto.userId);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_MEMBERS_UPDATE, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_CREATE)
  async handleCreateTeam(@MessageBody() dto: CreateTeamDto) {
    await this.roomService.createTeam(dto.roomId, dto.name);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_CREATED, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_DELETE)
  async handleDeleteTeam(@MessageBody() dto: DeleteTeamDto) {
    await this.roomService.deleteTeam(dto.roomId, dto.teamId);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_DELETED, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_ASSIGN)
  async handleAssignUserToTeam(@MessageBody() dto: AssignUserToTeamDto) {
    await this.roomService.assignUserToTeam(dto.roomId, dto.teamId, dto.userId);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_UPDATED, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_REMOVE)
  async handleRemoveUserFromTeam(@MessageBody() dto: RemoveUserFromTeamDto) {
    await this.roomService.removeUserFromTeam(
      dto.roomId,
      dto.teamId,
      dto.userId,
    );
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_UPDATED, {
      room,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.ROOM_START)
  async handleStartRoom(@MessageBody() dto: StartRoomDto) {
    await this.roomService.startRoom(dto.roomId, dto.maxRounds ?? 5);
    const room = await this.roomService.getRoomWithFullDetails(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_STARTED, {
      room,
    });

    // Also GAME_STARTED on the same channel
    if (room._id && room.activeGameId) {
      this.realtime.gameStarted(dto.roomId, {
        roomId: room._id.toString(),
        gameId: room.activeGameId.toString(),
      });
    }
    return room;
  }
}
