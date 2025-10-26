import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GameService } from './game.service';
import { StartTurnDto } from './dto/start-turn.dto';
import { SubmitResultDto } from './dto/submit-result.dto';

@ApiTags('Game')
@Controller('rooms/:roomId/game')
export class GameController {
  constructor(private readonly game: GameService) {}

  @Get()
  getGame(@Param('roomId') roomId: string) {
    return this.game.getGame(roomId);
  }

  @Post('rounds/start')
  startRound(@Param('roomId') roomId: string) {
    return this.game.startRound(roomId);
  }

  @Post('turns/start')
  startTurn(@Param('roomId') roomId: string, @Body() dto: StartTurnDto) {
    return this.game.startTurn(roomId, dto.teamId, dto.durationSeconds);
  }

  @Post('turns/end')
  endTurn(@Param('roomId') roomId: string, @Body('teamId') teamId: string) {
    return this.game.endTurn(roomId, teamId);
  }

  @Post('submit')
  submit(@Param('roomId') roomId: string, @Body() dto: SubmitResultDto) {
    return this.game.submitResult(roomId, dto.teamId, dto.result);
  }

  @Get('scoreboard')
  scoreboard(@Param('roomId') roomId: string) {
    return this.game.scoreboard(roomId);
  }

  @Post('end')
  end(@Param('roomId') roomId: string) {
    return this.game.endGame(roomId);
  }
}
