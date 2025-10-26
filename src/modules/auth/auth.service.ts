import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { User } from '../../infra/database/schemas/user.schema';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { SignUpDto } from './dto/signup.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { Role } from 'src/shared/roles';
import { appConfig } from 'src/infra/config';
import { ConfigService } from '@nestjs/config';
import { UserRequest } from './interfaces';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // --- Registration ---
  async signUp(signUpDto: SignUpDto) {
    const { email, username, password } = signUpDto;
    try {
      // Hash the password
      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = await this.userModel.create({
        email,
        username,
        passwordHash: hashedPassword,
      });

      const payload: JwtPayload = {
        sub: String(newUser._id),
        role: newUser.role,
      };
      const accessToken = this.jwtService.sign(payload);
      const refreshToken = this.jwtService.sign(payload, {
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES'),
      });

      newUser.refreshToken = refreshToken;
      await newUser.save();

      return {
        _id: String(newUser._id),
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        avatarUrl: newUser.avatarUrl,
        totalGames: newUser.totalGames,
        totalWins: newUser.totalWins,
        accessToken,
        refreshToken,
      };
    } catch (err: unknown) {
      const error = err as {
        code?: number;
        keyPattern?: Record<string, unknown>;
      };

      if (error.code === 11000) {
        // Check if the error is a duplicate key error (E11000)
        if (error.keyPattern?.username) {
          throw new BadRequestException(
            `The username '${username}' is already taken. Please choose another one.`,
          );
        } else if (error.keyPattern?.email) {
          throw new BadRequestException(
            `The email '${email}' is already in use. Please use another one.`,
          );
        }
      }
      // Throw any other errors not related to duplicates
      throw new InternalServerErrorException(
        'An unexpected error occurred during registration.',
      );
    }
  }

  // --- Login ---
  async login(user: UserRequest) {
    const payload = { sub: user._id, role: user.role };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES'),
    });

    const updatedUser = await this.userModel.findByIdAndUpdate(
      payload.sub,
      {
        refreshToken,
      },
      { new: true },
    );

    if (!updatedUser) {
      throw new UnauthorizedException('User no longer exists.');
    }

    return {
      _id: String(updatedUser._id),
      username: updatedUser.username,
      email: updatedUser.email,
      role: updatedUser.role,
      avatarUrl: updatedUser.avatarUrl,
      totalGames: updatedUser.totalGames,
      totalWins: updatedUser.totalWins,
      accessToken,
      refreshToken,
    };
  }

  async logout(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, {
      refreshToken: null,
    });
  }

  async verifyRefreshToken(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(
        refreshToken,
        { secret: appConfig().jwtSecret },
      );

      const user = await this.userModel.findById(payload.sub);
      if (!user) throw new UnauthorizedException('User not found');

      return payload;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  generateAccessToken(userId: string, role: Role): string {
    const payload: JwtPayload = { sub: userId, role };
    return this.jwtService.sign(payload);
  }

  async validateUser(usernameOrEmail: string, password: string) {
    const user = await this.userModel.findOne({
      $or: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
    });

    if (!user) return null;

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return null;
    }

    return {
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      totalGames: user.totalGames,
      totalWins: user.totalWins,
    };
  }
}
