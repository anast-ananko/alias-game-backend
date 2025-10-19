import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class AssignUserToTeamDto {
  @ApiProperty({ description: 'Room ID' })
  @IsString()
  roomId: string;

  @ApiProperty({ description: 'Team ID' })
  @IsString()
  teamId: string;

  @ApiProperty({ description: 'User ID to assign' })
  @IsString()
  userId: string;
}
