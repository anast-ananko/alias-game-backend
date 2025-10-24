import { ApiProperty } from '@nestjs/swagger';

export class ChatMessageDto {
  @ApiProperty({ example: '68f69ad43df7d1207bacb655' })
  _id: string;

  @ApiProperty({
    example: { _id: '68f674b7abd1eda46862c258', name: 'Fun Game Room' },
  })
  room: {
    _id: string;
    name: string;
  };

  @ApiProperty({
    example: { _id: '68f697e843cbc48a30dc1c97', username: 'johndoe' },
  })
  user: {
    _id: string;
    username: string;
  };

  @ApiProperty({})
  avatarUrl: string;

  @ApiProperty({ example: 'Hey, how are you?' })
  content: string;

  @ApiProperty({ example: '2025-10-20T12:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-10-20T12:00:00Z' })
  updatedAt: Date;
}
