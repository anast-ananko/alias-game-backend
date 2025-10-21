import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class StartRoomDto {
  @ApiProperty({ description: 'Room ID to start' })
  @IsString()
  roomId: string;

  @ApiPropertyOptional({ description: 'Maximum number of rounds', default: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxRounds?: number;
}
