import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthenticatedSocket } from '../interfaces/authenticated-socket.interface';
import { Role } from 'src/shared/roles';

@Injectable()
export class WsRolesGuard implements CanActivate {
  constructor(private requiredRole: Role) {}

  canActivate(context: ExecutionContext): boolean {
    const client = context.switchToWs().getClient<AuthenticatedSocket>();
    return client.data?.user?.role === this.requiredRole;
  }
}
