import { Injectable, Logger } from '@nestjs/common';
import type { Server } from 'socket.io';
import { SOCKET_EVENTS } from '../../shared/socket/socket-events';
import { Word } from '../../infra/database/schemas/word.schema';

@Injectable()
export class RoomRealtimeService {
  private server?: Server;
  private readonly log = new Logger(RoomRealtimeService.name);

  setServer(server: Server) {
    this.server = server;
    this.log.log('Socket server attached to RoomRealtimeService');
  }

  /** Low-level access (used internally) */
  to(roomId: string) {
    if (!this.server) {
      this.log.warn(`emit to ${roomId} ignored: server not ready`);
      // no-op shim
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      return { emit: (_e: string, _p: unknown) => void 0 };
    }
    return this.server.to(roomId);
  }

  // --- Game event helpers ---
  gameStarted(roomId: string, payload: { roomId: string; gameId: string }) {
    this.to(roomId).emit(SOCKET_EVENTS.GAME_STARTED, payload);
  }

  roundStarted(roomId: string, payload: { round: number }) {
    this.to(roomId).emit(SOCKET_EVENTS.ROUND_STARTED, payload);
  }

  turnStarted(
    roomId: string,
    payload: {
      teamId: string;
      endsAt: string;
      round: number;
      describerUserId: string;
      word: Word | null;
    },
  ) {
    this.to(roomId).emit(SOCKET_EVENTS.TURN_STARTED, payload);
  }

  turnEnded(
    roomId: string,
    payload: { teamId: string; round: number; reason: 'timeout' | 'manual' },
  ) {
    this.to(roomId).emit(SOCKET_EVENTS.TURN_ENDED, payload);
  }

  roundCompleted(roomId: string, payload: { round: number }) {
    this.to(roomId).emit('game:round:completed', payload);
  }

  scoreUpdated(
    roomId: string,
    payload: { teamId: string; delta: number; newScore: number },
  ) {
    this.to(roomId).emit(SOCKET_EVENTS.SCORE_UPDATED, payload);
  }

  gameEnded(roomId: string, payload: { finalScores: Record<string, number> }) {
    this.to(roomId).emit(SOCKET_EVENTS.GAME_ENDED, payload);
  }

  wordResultSubmitted(
    roomId: string,
    payload: {
      teamId: string;
      round: number;
      result: 'correct' | 'skip' | 'forbidden';
      delta: number;
      wordText?: string;
      guessText?: string;
      nextWord: string | null;
    },
  ) {
    this.to(roomId).emit(SOCKET_EVENTS.WORD_RESULT_SUBMITTED, payload);
  }
}
