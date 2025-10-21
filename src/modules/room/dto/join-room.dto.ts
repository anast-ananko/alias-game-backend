import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class JoinRoomDto {
  @ApiProperty({ description: 'Room ID to join' })
  @IsString()
  roomId: string;

  @ApiProperty({ description: 'User ID joining the room' })
  @IsString()
  userId: string;
}
