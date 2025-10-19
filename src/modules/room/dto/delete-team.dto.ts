import { IsString, IsNotEmpty } from 'class-validator';

export class DeleteTeamDto {
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @IsString()
  @IsNotEmpty()
  teamId: string;
}
