import { Role } from 'src/shared/roles';

export interface UserRequest {
  _id: string;
  role: Role;
}
