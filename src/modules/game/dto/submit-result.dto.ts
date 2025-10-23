import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class SubmitResultDto {
  @IsString()
  teamId!: string; // must match Game.teams[].id

  @IsString()
  @IsIn(['correct', 'skip', 'forbidden'])
  result!: 'correct' | 'skip' | 'forbidden';

  @IsOptional()
  @IsString()
  wordText?: string;

  // optional override if you want to directly send +1/0/-1
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(-5)
  overrideDelta?: number;
}
