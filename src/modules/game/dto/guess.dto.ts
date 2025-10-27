import { IsString } from 'class-validator';

export class GuessDto {
  @IsString() teamId!: string;
  @IsString() wordText!: string; // the word currently in play
  @IsString() guessText!: string; // what the teammate said
}
