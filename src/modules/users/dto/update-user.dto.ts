import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({
    description: 'New username of the user',
    example: 'player123',
  })
  @IsOptional()
  @IsString()
  @Length(3, 50)
  username?: string;

  @ApiPropertyOptional({
    description: 'New email address of the user',
    example: 'user@example.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;
}
