import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { UsersService } from 'src/modules/users/users.service';
import { appConfig } from 'src/infra/config';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { UserRequest } from '../interfaces';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: appConfig().jwtSecret,
      // passReqToCallback: true,
    });
  }

  async validate(payload: JwtPayload): Promise<UserRequest | null> {
    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      return null;
    }

    return { _id: payload.sub, role: payload.role };
  }
}
