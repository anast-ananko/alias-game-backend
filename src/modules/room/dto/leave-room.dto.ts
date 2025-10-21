import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class LeaveRoomDto {
  @ApiProperty({ description: 'Room ID to leave' })
  @IsString()
  roomId: string;

  @ApiProperty({ description: 'User ID leaving the room' })
  @IsString()
  userId: string;
}
