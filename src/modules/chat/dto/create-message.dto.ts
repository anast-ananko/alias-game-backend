import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsString, Length } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: '68f674b7abd1eda46862c258' })
  @IsMongoId()
  roomId: string;

  @ApiProperty({ example: '68f697e843cbc48a30dc1c97' })
  @IsMongoId()
  userId: string;

  @ApiProperty({ example: 'Hey, how are you?' })
  @IsString()
  @Length(1, 1000)
  content: string;
}
