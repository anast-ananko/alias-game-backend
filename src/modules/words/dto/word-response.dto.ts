import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class WordResponseDto {
  @ApiProperty({
    example: '68f9249243cbc48a30dc1cca',
    description: 'Unique identifier of the word document',
  })
  _id: Types.ObjectId;

  @ApiProperty({
    example: 'Elephant',
    description: 'The actual text or word value',
  })
  text: string;

  @ApiProperty({
    example: 'animals',
    description: 'Category or classification of the word',
  })
  category: string;
}
