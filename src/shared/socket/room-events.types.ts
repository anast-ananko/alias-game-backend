import { JoinRoomDto } from '../../modules/room/dto/join-room.dto';
import { LeaveRoomDto } from '../../modules/room/dto/leave-room.dto';
import { CreateTeamDto } from '../../modules/room/dto/create-team.dto';
import { DeleteTeamDto } from '../../modules/room/dto/delete-team.dto';
import { AssignUserToTeamDto } from '../../modules/room/dto/assign-user-to-team.dto';
import { RemoveUserFromTeamDto } from '../../modules/room/dto/remove-user-from-team.dto';
import { StartRoomDto } from '../../modules/room/dto/start-room.dto';
import { SOCKET_EVENTS } from './socket-events';

export interface RoomIncoming {
  [SOCKET_EVENTS.ROOM_JOIN]: JoinRoomDto;
  [SOCKET_EVENTS.ROOM_LEAVE]: LeaveRoomDto;
  [SOCKET_EVENTS.ROOM_START]: StartRoomDto;

  [SOCKET_EVENTS.TEAM_CREATE]: CreateTeamDto;
  [SOCKET_EVENTS.TEAM_DELETE]: DeleteTeamDto;
  [SOCKET_EVENTS.TEAM_ASSIGN]: AssignUserToTeamDto;
  [SOCKET_EVENTS.TEAM_REMOVE]: RemoveUserFromTeamDto;
}

export interface RoomOutgoing {
  [SOCKET_EVENTS.ROOM_MEMBERS_UPDATE]: { roomId: string; members: string[] };
  [SOCKET_EVENTS.ROOM_STARTED]: {
    roomId: string;
    activeGameId?: string;
    phase: string;
  };
  [SOCKET_EVENTS.TEAM_CREATED]: {
    roomId: string;
    team: { id: string; name: string; players: string[] };
  };
  [SOCKET_EVENTS.TEAM_DELETED]: { roomId: string; teamId: string };
  [SOCKET_EVENTS.TEAM_UPDATED]: {
    roomId: string;
    team: { id: string; name: string; players: string[] } | null;
  };
}
