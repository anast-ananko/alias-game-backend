import { SetMetadata } from '@nestjs/common';
import { Role as Roles } from 'src/shared/roles';

export const ROLE_KEY = 'role';
export const Role = (role: Roles) => SetMetadata(ROLE_KEY, role);
