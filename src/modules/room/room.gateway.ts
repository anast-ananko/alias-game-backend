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
import { RoomService } from './room.service';
import { JoinRoomDto } from './dto/join-room.dto';
import { LeaveRoomDto } from './dto/leave-room.dto';
import { CreateTeamDto } from './dto/create-team.dto';
import { DeleteTeamDto } from './dto/delete-team.dto';
import { AssignUserToTeamDto } from './dto/assign-user-to-team.dto';
import { RemoveUserFromTeamDto } from './dto/remove-user-from-team.dto';
import { StartRoomDto } from './dto/start-room.dto';
import { SOCKET_EVENTS } from '../../shared/socket/socket-events';
import { UseFilters } from '@nestjs/common';
import { WebSocketExceptionsFilter } from 'src/common/filters/ws-global-exception.filter';

@WebSocketGateway({ cors: true })
@UseFilters(new WebSocketExceptionsFilter())
export class RoomGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;

  constructor(private readonly roomService: RoomService) {}

  afterInit(server: Server) {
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
    const room = await this.roomService.joinRoom(dto.roomId, dto.userId);
    client.join(dto.roomId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_MEMBERS_UPDATE, {
      roomId: dto.roomId,
      members: room.members.map((m) => m.toString()),
    });
    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.ROOM_LEAVE)
  async handleLeave(
    @MessageBody() dto: LeaveRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.leaveRoom(dto.roomId, dto.userId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_MEMBERS_UPDATE, {
      roomId: dto.roomId,
      members: room.members.map((m) => m.toString()),
    });
    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_CREATE)
  async handleCreateTeam(
    @MessageBody() dto: CreateTeamDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.createTeam(
      dto.roomId,
      dto.teamId,
      dto.name,
    );

    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_CREATED, {
      roomId: dto.roomId,
      team: { id: dto.teamId, name: dto.name, players: [] },
    });
    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_DELETE)
  async handleDeleteTeam(
    @MessageBody() dto: DeleteTeamDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.deleteTeam(dto.roomId, dto.teamId);

    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_DELETED, {
      roomId: dto.roomId,
      teamId: dto.teamId,
    });
    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_ASSIGN)
  async handleAssignUserToTeam(
    @MessageBody() dto: AssignUserToTeamDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.assignUserToTeam(
      dto.roomId,
      dto.teamId,
      dto.userId,
    );

    const team = room.teams.find((t) => t.id === dto.teamId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_UPDATED, {
      roomId: dto.roomId,
      team: team
        ? {
            id: team.id,
            name: team.name,
            players: team.players.map((p) => p.toString()),
          }
        : null,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.TEAM_REMOVE)
  async handleRemoveUserFromTeam(
    @MessageBody() dto: RemoveUserFromTeamDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.removeUserFromTeam(
      dto.roomId,
      dto.teamId,
      dto.userId,
    );

    const team = room.teams.find((t) => t.id === dto.teamId);
    this.server.to(dto.roomId).emit(SOCKET_EVENTS.TEAM_UPDATED, {
      roomId: dto.roomId,
      team: team
        ? {
            id: team.id,
            name: team.name,
            players: team.players.map((p) => p.toString()),
          }
        : null,
    });

    return room;
  }

  @SubscribeMessage(SOCKET_EVENTS.ROOM_START)
  async handleStartRoom(
    @MessageBody() dto: StartRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const room = await this.roomService.startRoom(
      dto.roomId,
      dto.maxRounds ?? 5,
    );

    this.server.to(dto.roomId).emit(SOCKET_EVENTS.ROOM_STARTED, {
      roomId: room._id.toString(),
      activeGameId: room.activeGameId?.toString(),
      phase: room.phase,
    });
    return room;
  }
}
