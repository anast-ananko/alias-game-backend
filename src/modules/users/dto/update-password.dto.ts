import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class UpdatePasswordDto {
  @ApiProperty({
    description: 'Current user password for verification',
    example: 'oldPassword123',
  })
  @IsString()
  currentPassword: string;

  @ApiProperty({
    description:
      'New password (must contain at least one letter and one number)',
    example: 'StrongPass1',
  })
  @IsNotEmpty({ message: 'This field is required.' })
  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long.' })
  newPassword: string;
}
