import { Role } from 'src/shared/roles';

export interface JwtPayload {
  sub: string;
  role: Role;
}
