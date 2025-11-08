/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Role } from 'src/shared/roles';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

const mockUserModel = () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  updateOne: jest.fn(),
});

const mockCloudinaryService = {
  upload: jest.fn(),
  delete: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;
  let model: ReturnType<typeof mockUserModel>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken('User'), useFactory: mockUserModel },
        { provide: CloudinaryService, useValue: mockCloudinaryService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    model = module.get(getModelToken('User'));
  });

  afterEach(() => jest.clearAllMocks());

  describe('findByEmail', () => {
    it('should find a user by email (case insensitive)', async () => {
      const mockUser = { email: 'test@example.com' };
      model.findOne.mockResolvedValue(mockUser);

      const result = await service.findByEmail('TEST@example.com');
      expect(model.findOne).toHaveBeenCalledWith({ email: 'test@example.com' });
      expect(result).toBe(mockUser);
    });
  });

  describe('findById', () => {
    it('should return user by id', async () => {
      const mockUser = { _id: '1' };
      model.findById.mockResolvedValue(mockUser);

      const result = await service.findById('1');
      expect(model.findById).toHaveBeenCalledWith('1');
      expect(result).toBe(mockUser);
    });
  });

  describe('getById', () => {
    it('should return user without passwordHash', async () => {
      const mockUser = {
        _id: '123',
        select: jest.fn().mockResolvedValue({ _id: '123' }),
      };
      model.findById.mockReturnValue(mockUser);

      const result = await service.getById('123');
      expect(model.findById).toHaveBeenCalledWith('123');
      expect(mockUser.select).toHaveBeenCalledWith(
        '-passwordHash -refreshToken',
      );
      expect(result).toEqual({ _id: '123' });
    });

    it('should throw NotFoundException if user not found', async () => {
      const mockUser = { select: jest.fn().mockResolvedValue(null) };
      model.findById.mockReturnValue(mockUser);

      await expect(service.getById('x')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const existingUser = {
      _id: '1',
      email: 'old@example.com',
      username: 'olduser',
      save: jest.fn().mockResolvedValue({}),
      toObject: jest.fn().mockReturnValue({ id: '1' }),
    };

    beforeEach(() => {
      model.findById.mockResolvedValue(existingUser);
    });

    it('should throw NotFound if user missing', async () => {
      model.findById.mockResolvedValueOnce(null);
      await expect(service.update('x', {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequest if email already in use', async () => {
      model.findOne.mockResolvedValueOnce({
        _id: '2',
        email: 'taken@example.com',
      });
      await expect(
        service.update('1', { email: 'taken@example.com' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequest if username already taken', async () => {
      model.findOne.mockResolvedValueOnce({ _id: '2', username: 'taken' });
      await expect(service.update('1', { username: 'taken' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should update user successfully', async () => {
      model.findOne.mockResolvedValueOnce(null);
      const dto = { email: 'new@example.com' };
      const result = await service.update('1', dto);
      expect(existingUser.save).toHaveBeenCalled();
      expect(result).toEqual({ id: '1' });
    });
  });

  describe('list', () => {
    it('should list users with filters', async () => {
      model.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([{ username: 'john' }]),
      });
      model.countDocuments.mockResolvedValue(1);

      const result = await service.list({
        q: 'john',
        role: 'user',
        limit: 10,
        offset: 0,
      });

      expect(model.find).toHaveBeenCalled();
      expect(result.items[0].username).toBe('john');
      expect(result.total).toBe(1);
    });
  });

  describe('changeRole', () => {
    it('should update user role', async () => {
      model.findByIdAndUpdate.mockResolvedValue({ _id: '1', role: Role.Admin });
      const result = await service.changeRole('1', Role.Admin);
      expect(model.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { role: Role.Admin },
        { new: true },
      );
      expect(result.role).toBe(Role.Admin);
    });

    it('should throw NotFound if user not found', async () => {
      model.findByIdAndUpdate.mockResolvedValue(null);
      await expect(service.changeRole('1', Role.Admin)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('should delete user', async () => {
      model.findByIdAndDelete.mockResolvedValue({ _id: '1' });
      await service.delete('1');
      expect(model.findByIdAndDelete).toHaveBeenCalledWith('1');
    });

    it('should throw NotFound if missing', async () => {
      model.findByIdAndDelete.mockResolvedValue(null);
      await expect(service.delete('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('incrementStats', () => {
    it('should call updateOne with increments', async () => {
      await service.incrementStats('1', { games: 2, wins: 1 });
      expect(model.updateOne).toHaveBeenCalledWith(
        { _id: '1' },
        { $inc: { totalGames: 2, totalWins: 1 } },
      );
    });
  });
});
