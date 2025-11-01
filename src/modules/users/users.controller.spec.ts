/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { Role } from 'src/shared/roles';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<UsersService>;

  const mockUser = {
    _id: '123',
    username: 'john',
    email: 'john@example.com',
    role: Role.User,
    totalGames: 0,
    totalWins: 0,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            getById: jest.fn(),
            update: jest.fn(),
            updatePassword: jest.fn(),
          },
        },
      ],
    })
      // override JwtAuthGuard for unit tests
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get(UsersService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getMe', () => {
    it('should return current user profile', async () => {
      (usersService.getById as jest.Mock).mockResolvedValue(mockUser);

      const req = { user: { _id: '123', role: Role.User } } as any;
      const result = await controller.getMe(req);

      expect(usersService.getById).toHaveBeenCalledWith('123');
      expect(result).toEqual(mockUser);
    });
  });

  describe('updateMe', () => {
    it('should update current user profile', async () => {
      const dto: UpdateUserDto = { username: 'newname' } as any;
      const updatedUser = { ...mockUser, username: 'newname' };

      (usersService.update as jest.Mock).mockResolvedValue(updatedUser);

      const req = { user: { _id: '123', role: Role.User } } as any;
      const result = await controller.updateMe(req, dto);

      expect(usersService.update).toHaveBeenCalledWith('123', dto);
      expect(result).toEqual(updatedUser);
    });
  });

  describe('updatePassword', () => {
    it('should call service to update password', async () => {
      const dto: UpdatePasswordDto = {
        currentPassword: 'oldPass',
        newPassword: 'newPass',
      };
      const message = { message: 'Password updated successfully' };
      (usersService.updatePassword as jest.Mock).mockResolvedValue(message);

      const req = { user: { _id: '123', role: Role.User } } as any;
      const result = await controller.updatePassword(req, dto);

      expect(usersService.updatePassword).toHaveBeenCalledWith('123', dto);
      expect(result).toEqual(message);
    });
  });
});
