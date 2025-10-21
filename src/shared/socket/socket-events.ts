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
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
