import type { RoomIncoming, RoomOutgoing } from './room-events.types';

export interface SocketEventsMap {
  incoming: RoomIncoming;
  outgoing: RoomOutgoing;
}
