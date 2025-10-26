import { Injectable } from '@nestjs/common';

export type RoundEvent = {
  ts: number;
  teamId: string;
  result: 'correct' | 'skip' | 'forbidden';
  delta: number;
  wordText: string | null;
};

type RoundState = {
  scores: Map<string, number>; // teamId -> delta sum (this round)
  events: RoundEvent[];
};

@Injectable()
export class GameStateStore {
  // roomId -> roundNumber -> RoundState
  private store = new Map<string, Map<number, RoundState>>();

  private initRound(roomId: string, roundNumber: number, teamIds: string[]) {
    const scores = new Map<string, number>();
    teamIds.forEach((id) => scores.set(id, 0));
    return { scores, events: [] } as RoundState;
  }

  ensureRound(roomId: string, roundNumber: number, teamIds: string[]) {
    let rounds = this.store.get(roomId);
    if (!rounds) {
      rounds = new Map();
      this.store.set(roomId, rounds);
    }
    let round = rounds.get(roundNumber);
    if (!round) {
      round = this.initRound(roomId, roundNumber, teamIds);
      rounds.set(roundNumber, round);
    }
    return round;
  }

  resetRound(roomId: string, roundNumber: number, teamIds: string[]) {
    let rounds = this.store.get(roomId);
    if (!rounds) {
      rounds = new Map();
      this.store.set(roomId, rounds);
    }
    const round = this.initRound(roomId, roundNumber, teamIds);
    rounds.set(roundNumber, round);
  }

  addDelta(
    roomId: string,
    roundNumber: number,
    teamId: string,
    delta: number,
    event: RoundEvent,
  ) {
    const round = this.ensureRound(roomId, roundNumber, []);
    round.scores.set(teamId, (round.scores.get(teamId) ?? 0) + delta);
    round.events.push(event);
  }

  getRound(roomId: string, roundNumber: number) {
    return this.store.get(roomId)?.get(roundNumber) ?? null;
  }

  clearRoom(roomId: string) {
    this.store.delete(roomId);
  }
}
