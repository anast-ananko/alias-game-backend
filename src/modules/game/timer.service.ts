import { Injectable, Logger } from '@nestjs/common';

type TimerRef = ReturnType<typeof setTimeout>;

@Injectable()
export class TimerService {
  private readonly log = new Logger(TimerService.name);
  private turnTimers = new Map<string, TimerRef>(); // key: roomId

  startTurn(roomId: string, ms: number, onTimeout: () => void) {
    this.stopTurn(roomId);
    const ref = setTimeout(() => {
      this.turnTimers.delete(roomId);
      try {
        onTimeout();
      } catch (e) {
        this.log.error(e);
      }
    }, ms);
    this.turnTimers.set(roomId, ref);
  }

  stopTurn(roomId: string) {
    const ref = this.turnTimers.get(roomId);
    if (ref) {
      clearTimeout(ref);
      this.turnTimers.delete(roomId);
    }
  }
}
