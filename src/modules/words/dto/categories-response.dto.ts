import { ApiProperty } from '@nestjs/swagger';

export class CategoriesResponseDto {
  @ApiProperty({
    example: ['animals', 'music'],
    description: 'Get available categories',
  })
  categories: string[];
}
