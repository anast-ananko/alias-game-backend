/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
import {
  BadRequestException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Role } from 'src/shared/roles/role.enum';

import { User } from 'src/infra/database/schemas/user.schema';

jest.mock('bcryptjs');
jest.mock('@nestjs/jwt');

describe('AuthService', () => {
  let authService: AuthService;
  let userModel: jest.Mocked<Model<User>>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    userModel = {
      create: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findById: jest.fn(),
      findOne: jest.fn(),
    } as unknown as jest.Mocked<Model<User>>;

    jwtService = {
      sign: jest.fn().mockReturnValue('mockAccessToken'),
      verifyAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_REFRESH_EXPIRES') return '7d';
        if (key === 'JWT_EXPIRES') return '1h';
        if (key === 'JWT_SECRET') return 'supersecret';
        return null;
      }),
    } as unknown as jest.Mocked<ConfigService>;

    authService = new AuthService(userModel, jwtService, configService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('should create user and return tokens', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPass');
      const mockUser = {
        _id: '123',
        username: 'john',
        email: 'john@example.com',
        role: Role.User,
        avatarUrl: null,
        totalGames: 0,
        totalWins: 0,
        save: jest.fn(),
      };

      userModel.create.mockResolvedValue(mockUser as any);

      const result = await authService.signUp({
        username: 'john',
        email: 'john@example.com',
        password: '123456',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('123456', 10);
      expect(userModel.create).toHaveBeenCalled();
      expect(jwtService.sign).toHaveBeenCalled();
      expect(mockUser.save).toHaveBeenCalled();
      expect(result).toHaveProperty('accessToken', 'mockAccessToken');
      expect(result).toHaveProperty('refreshToken', 'mockAccessToken');
    });

    it('should throw BadRequestException on duplicate username', async () => {
      userModel.create.mockRejectedValue({
        code: 11000,
        keyPattern: { username: 1 },
      });
      await expect(
        authService.signUp({
          username: 'john',
          email: 'john@example.com',
          password: '123456',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException on duplicate email', async () => {
      userModel.create.mockRejectedValue({
        code: 11000,
        keyPattern: { email: 1 },
      });
      await expect(
        authService.signUp({
          username: 'john',
          email: 'john@example.com',
          password: '123456',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException for unknown errors', async () => {
      userModel.create.mockRejectedValue(new Error('DB crash'));
      await expect(
        authService.signUp({
          username: 'john',
          email: 'john@example.com',
          password: '123456',
        }),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  // --- login ---
  describe('login', () => {
    it('should login user and update refresh token', async () => {
      userModel.findByIdAndUpdate.mockResolvedValue({
        _id: '123',
        username: 'john',
        email: 'john@example.com',
        role: Role.User,
        avatarUrl: null,
        totalGames: 5,
        totalWins: 2,
      } as any);

      const result = await authService.login({
        _id: '123',
        role: Role.User,
      } as any);

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedException if user not found', async () => {
      userModel.findByIdAndUpdate.mockResolvedValue(null);
      await expect(
        authService.login({ _id: 'notfound', role: Role.User } as any),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // --- logout ---
  describe('logout', () => {
    it('should clear refreshToken', async () => {
      userModel.findByIdAndUpdate.mockResolvedValue({});
      await authService.logout('123');
      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith('123', {
        refreshToken: null,
      });
    });
  });

  // --- verifyRefreshToken ---
  describe('verifyRefreshToken', () => {
    it('should verify and return payload', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: '123',
        role: Role.User,
      });
      userModel.findById.mockResolvedValue({ _id: '123' });

      const result = await authService.verifyRefreshToken('token');
      expect(result).toEqual({ sub: '123', role: Role.User });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      jwtService.verifyAsync.mockResolvedValue({ sub: '123' });
      userModel.findById.mockResolvedValue(null);
      await expect(authService.verifyRefreshToken('token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if invalid token', async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error('bad token'));
      await expect(authService.verifyRefreshToken('token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('generateAccessToken', () => {
    it('should return a JWT string', () => {
      const token = authService.generateAccessToken('123', Role.User);
      expect(token).toBe('mockAccessToken');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: '123',
        role: Role.User,
      });
    });
  });

  describe('validateUser', () => {
    it('should return user if password matches', async () => {
      const mockUser = {
        _id: '1',
        username: 'john',
        email: 'john@example.com',
        role: Role.User,
        passwordHash: 'hash',
        avatarUrl: null,
        totalGames: 0,
        totalWins: 0,
      };
      userModel.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.validateUser('john', '123');
      expect(result).toHaveProperty('email', 'john@example.com');
    });

    it('should return null if password does not match', async () => {
      userModel.findOne.mockResolvedValue({ passwordHash: 'hash' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.validateUser('john', 'wrong');
      expect(result).toBeNull();
    });

    it('should return null if user not found', async () => {
      userModel.findOne.mockResolvedValue(null);
      const result = await authService.validateUser('no', '123');
      expect(result).toBeNull();
    });
  });
});
