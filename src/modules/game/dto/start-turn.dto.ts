import { IsInt, Min, IsString } from 'class-validator';

export class StartTurnDto {
  @IsString() teamId: string;
  @IsInt() @Min(5) durationSeconds: number; // e.g., 60
}
