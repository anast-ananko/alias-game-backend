import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class RemoveUserFromTeamDto {
  @ApiProperty({ description: 'Room ID' })
  @IsString()
  roomId: string;

  @ApiProperty({ description: 'Team ID' })
  @IsString()
  teamId: string;

  @ApiProperty({ description: 'User ID to remove from team' })
  @IsString()
  userId: string;
}
