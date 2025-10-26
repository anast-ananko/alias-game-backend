import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Username or email to log in',
    example: 'user123 or user@example.com',
  })
  @IsNotEmpty({ message: 'This field is required.' })
  @IsString()
  readonly usernameOrEmail: string;

  @ApiProperty({
    description: 'Password for the user account',
    example: 'password123',
  })
  @IsNotEmpty({ message: 'This field is required.' })
  @IsString()
  readonly password: string;
}
