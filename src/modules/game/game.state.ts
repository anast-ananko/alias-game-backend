import { Injectable } from '@nestjs/common';

// In-memory round store (singleton)
type RoundEvent = {
  ts: number;
  teamId: string;
  result: 'correct' | 'skip' | 'forbidden';
  delta: number;
  wordText?: string | null;
};

type RoundState = {
  scores: Map<string, number>;
  events: RoundEvent[];
};

@Injectable()
export class GameStateStore {
  // roomId -> roundNumber -> RoundState
  private rounds = new Map<string, Map<number, RoundState>>();

  ensureRound(roomId: string, round: number, teamIds: string[]) {
    let roomMap = this.rounds.get(roomId);
    if (!roomMap) {
      roomMap = new Map();
      this.rounds.set(roomId, roomMap);
    }
    if (!roomMap.has(round)) {
      const scores = new Map<string, number>();
      for (const id of teamIds) scores.set(id, 0);
      roomMap.set(round, { scores, events: [] });
    }
    return roomMap.get(round)!;
  }

  getRound(roomId: string, round: number) {
    return this.rounds.get(roomId)?.get(round) || null;
  }

  addDelta(
    roomId: string,
    round: number,
    teamId: string,
    delta: number,
    event: RoundEvent,
  ) {
    const state = this.rounds.get(roomId)?.get(round);
    if (!state) return;
    state.scores.set(teamId, (state.scores.get(teamId) || 0) + delta);
    state.events.push(event);
  }

  resetRound(roomId: string, round: number, teamIds: string[]) {
    const rm = this.rounds.get(roomId) ?? new Map<number, RoundState>();
    const scores = new Map<string, number>();
    for (const id of teamIds) scores.set(id, 0);
    rm.set(round, { scores, events: [] });
    this.rounds.set(roomId, rm);
  }

  clearRoom(roomId: string) {
    this.rounds.delete(roomId);
  }
}
