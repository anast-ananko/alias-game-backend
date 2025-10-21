import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CreateTeamDto {
  @ApiProperty({ description: 'Room ID where the team is created' })
  @IsString()
  roomId: string;

  @ApiProperty({ description: 'Unique team ID' })
  @IsString()
  teamId: string;

  @ApiProperty({ description: 'Team name' })
  @IsString()
  name: string;
}
