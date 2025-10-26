import { ApiProperty } from '@nestjs/swagger';

export class RefreshResponseDto {
  @ApiProperty({ description: 'JWT access token for authenticated session' })
  accessToken: string;
}
