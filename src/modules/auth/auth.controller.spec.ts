/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { UnauthorizedException } from '@nestjs/common';
import { Role } from 'src/shared/roles';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<AuthService>;

  const mockResponse = () => {
    const res: any = {};
    res.cookie = jest.fn().mockReturnValue(res);
    res.clearCookie = jest.fn().mockReturnValue(res);
    return res;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            signUp: jest.fn(),
            login: jest.fn(),
            logout: jest.fn(),
            verifyRefreshToken: jest.fn(),
            generateAccessToken: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(LocalAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // --- signUp ---
  describe('signUp', () => {
    it('should register user and set refresh_token cookie', async () => {
      const isProd = process.env.NODE_ENV === 'production';
      const expectedSameSite = isProd ? 'none' : 'lax';
      const expectedSecure = isProd;

      const mockUser = {
        _id: '123',
        username: 'john',
        email: 'john@example.com',
        role: Role.User,
        avatarUrl: null,
        totalGames: 0,
        totalWins: 0,
        accessToken: 'access',
        refreshToken: 'refresh',
      };
      (authService.signUp as jest.Mock).mockResolvedValue(mockUser);

      const res = mockResponse();
      const result = await controller.signUp(
        { username: 'john', email: 'john@example.com', password: '123' },
        res,
      );

      expect(res.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh',
        expect.objectContaining({
          httpOnly: true,
          sameSite: expectedSameSite,
          secure: expectedSecure,
          maxAge: expect.any(Number),
        }),
      );
      expect(result).toEqual({
        user: {
          _id: '123',
          username: 'john',
          email: 'john@example.com',
          role: Role.User,
          avatarUrl: null,
          totalGames: 0,
          totalWins: 0,
        },
        accessToken: 'access',
      });
    });
  });

  describe('login', () => {
    it('should login user and set cookie', async () => {
      const mockUser = {
        _id: '123',
        username: 'john',
        email: 'john@example.com',
        role: Role.User,
        avatarUrl: null,
        totalGames: 0,
        totalWins: 0,
        accessToken: 'access',
        refreshToken: 'refresh',
      };
      (authService.login as jest.Mock).mockResolvedValue(mockUser);

      const res = mockResponse();
      const result = await controller.login(
        { user: { _id: '123', role: Role.User } } as any,
        res,
      );

      expect(authService.login).toHaveBeenCalled();
      expect(res.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh',
        expect.any(Object),
      );
      expect(result.accessToken).toBe('access');
      expect(result.user).toEqual(
        expect.objectContaining({
          username: 'john',
          email: 'john@example.com',
        }),
      );
    });
  });

  describe('logout', () => {
    it('should clear cookie and call logout on service', async () => {
      const res = mockResponse();
      const req = { user: { _id: '123' } } as any;

      await controller.logout(req, res);

      expect(res.clearCookie).toHaveBeenCalledWith('refresh_token');
      expect(authService.logout).toHaveBeenCalledWith('123');
    });
  });

  describe('refresh', () => {
    it('should throw UnauthorizedException if no cookie', async () => {
      const req = { cookies: {} } as any;
      await expect(controller.refresh(req)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should generate new access token', async () => {
      (authService.verifyRefreshToken as jest.Mock).mockResolvedValue({
        sub: '123',
        role: Role.User,
      });
      (authService.generateAccessToken as jest.Mock).mockReturnValue(
        'new-token',
      );

      const req = { cookies: { refresh_token: 'refresh' } } as any;

      const result = await controller.refresh(req);

      expect(authService.verifyRefreshToken).toHaveBeenCalledWith('refresh');
      expect(result).toEqual({ accessToken: 'new-token' });
    });
  });

  describe('adminProtected', () => {
    it('should return success message when guards pass', async () => {
      const result = controller.adminProtected();
      expect(result).toBe('This works only if the user is admin');
    });
  });
});
