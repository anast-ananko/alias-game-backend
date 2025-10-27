export const SOCKET_EVENTS = {
  // === Incoming (Client → Server) ===
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',
  ROOM_START: 'room:start',

  TEAM_CREATE: 'team:create',
  TEAM_DELETE: 'team:delete',
  TEAM_ASSIGN: 'team:assign',
  TEAM_REMOVE: 'team:remove',

  // === Outgoing (Server → Client) ===
  ROOM_STARTED: 'room:started',
  ROOM_MEMBERS_UPDATE: 'room:members:update',

  TEAM_CREATED: 'team:created',
  TEAM_DELETED: 'team:deleted',
  TEAM_UPDATED: 'team:updated',

  // Game events (Broadcasting via RoomGateway)
  GAME_STARTED: 'game:started',
  ROUND_STARTED: 'game:round:started',
  TURN_STARTED: 'game:turn:started',
  TURN_ENDED: 'game:turn:ended',
  SCORE_UPDATED: 'game:score:updated',
  GAME_ENDED: 'game:ended',

  // Word Events
  WORD_RESULT_SUBMITTED: 'word:result:submitted',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
