import { ApiProperty } from '@nestjs/swagger';
import { WordResponseDto } from './word-response.dto';
import { PaginationDto } from './pagination.dto';

export class WordsPaginatedResponseDto {
  @ApiProperty({
    type: [WordResponseDto],
    description: 'List of word items',
  })
  items: WordResponseDto[];

  @ApiProperty({
    type: PaginationDto,
    description: 'Pagination metadata',
  })
  pagination: PaginationDto;
}
