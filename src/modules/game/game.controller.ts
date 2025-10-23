import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GameService } from './game.service';
import { SubmitResultDto } from './dto/submit-result.dto';

@ApiTags('Game')
@ApiBearerAuth()
@Controller('rooms/:roomId/game')
export class GameController {
  constructor(private readonly game: GameService) {}

  @Get()
  getState(@Param('roomId') roomId: string) {
    return this.game.getState(roomId);
  }

  @Post('rounds')
  startNextRound(@Param('roomId') roomId: string) {
    return this.game.startNextRound(roomId);
  }

  @Get('rounds/:roundNumber')
  getRound(
    @Param('roomId') roomId: string,
    @Param('roundNumber') roundNumber: string,
  ) {
    return this.game.getRound(roomId, Number(roundNumber));
  }

  //   curl -X POST http://localhost:3000/rooms/673100000000000000000010/game/rounds/2/submit \
  //  -H "Content-Type: application/json" \
  //  -d '{
  //    "teamId": "RED",
  //    "result": "correct",
  //    "wordText": "dragon"
  //  }'

  //   curl -X POST http://localhost:3000/rooms/673100000000000000000010/game/rounds/2/submit \
  //  -H "Content-Type: application/json" \
  //  -d '{
  //    "teamId": "BLUE",
  //    "result": "forbidden",
  //    "wordText": "apple"
  //  }'

  //   curl -X POST http://localhost:3000/rooms/673100000000000000000010/game/rounds/2/submit \
  //  -H "Content-Type: application/json" \
  //  -d '{
  //    "teamId": "BLUE",
  //    "result": "skip",
  //    "wordText": "banana"
  //  }'

  @Post('rounds/:roundNumber/submit')
  submit(
    @Param('roomId') roomId: string,
    @Param('roundNumber') roundNumber: string,
    @Body() dto: SubmitResultDto,
  ) {
    return this.game.submitResult(roomId, Number(roundNumber), dto);
  }

  @Get('scoreboard')
  scoreboard(@Param('roomId') roomId: string) {
    return this.game.scoreboard(roomId);
  }

  @Post('end')
  end(@Param('roomId') roomId: string) {
    return this.game.end(roomId);
  }
}
