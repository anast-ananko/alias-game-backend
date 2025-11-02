import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CreateWordDto {
  @ApiProperty({
    example: 'Elephant',
    description: 'The text of the word to be added',
    minLength: 1,
    maxLength: 120,
  })
  @IsString()
  @Length(1, 120)
  text: string;

  @ApiProperty({
    example: 'animals',
    description: 'The category to which the word belongs',
    minLength: 1,
    maxLength: 120,
  })
  @IsString()
  @Length(1, 120)
  category: string;
}
