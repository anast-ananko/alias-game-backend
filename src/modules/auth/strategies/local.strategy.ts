import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { UserRequest } from '../interfaces';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'usernameOrEmail' });
  }

  async validate(
    usernameOrEmail: string,
    password: string,
  ): Promise<UserRequest | null> {
    const user = await this.authService.validateUser(usernameOrEmail, password);

    if (!user) {
      throw new UnauthorizedException('Invalid username/email or password.');
    }

    return { _id: String(user._id), role: user.role };
  }
}
