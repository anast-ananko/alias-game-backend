import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({
    description: 'User ID',
    type: String,
    example: '64f1c2a5e3b8f1234567890a',
  })
  _id: string;

  @ApiProperty({
    description: 'Username of the user',
    type: String,
    example: 'john_doe',
  })
  username: string;

  @ApiProperty({
    description: 'Email of the user',
    type: String,
    example: 'john@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Avatar image URL for the user',
    type: String,
    required: false,
    example: 'https://example.com/avatar.jpg',
  })
  avatarUrl?: string;

  @ApiProperty({
    description: 'Total number of games played',
    type: Number,
    required: false,
    example: 42,
  })
  totalGames?: number;

  @ApiProperty({
    description: 'Total number of games won',
    type: Number,
    required: false,
    example: 27,
  })
  totalWins?: number;
}
