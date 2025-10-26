import type { Request } from 'express';
import type { UserRequest } from '../interfaces';

export interface RequestWithUser extends Request {
  user: UserRequest;
}
