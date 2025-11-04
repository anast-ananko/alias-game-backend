import { ApiProperty } from '@nestjs/swagger';

export class PaginationDto {
  @ApiProperty({
    example: 5,
    description: 'Total number of items available',
  })
  totalItems: number;

  @ApiProperty({
    example: 1,
    description: 'Current page number',
  })
  currentPage: number;

  @ApiProperty({
    example: 1,
    description: 'Total number of pages',
  })
  totalPages: number;
}
