import { join } from 'path';
import { unlink } from 'fs/promises';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, FilterQuery } from 'mongoose';
import * as bcrypt from 'bcryptjs';

import { User, UserDocument } from '../../infra/database/schemas';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CLOUDINARY_FOLDERS } from 'src/shared/types/cloudinary';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase() });
  }

  async findById(id: string) {
    return this.userModel.findById(id);
  }

  async getById(id: string): Promise<User> {
    const user = await this.userModel
      .findById(id)
      .select('-passwordHash -refreshToken');
    if (!user) throw new NotFoundException(`User with id ${id} not found`);

    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException(`User with id ${id} not found`);

    if (dto.email) {
      const existingEmailUser = await this.userModel.findOne({
        email: dto.email,
        _id: { $ne: id },
      });
      if (existingEmailUser)
        throw new BadRequestException(`Email '${dto.email}' is already in use`);
    }

    if (dto.username) {
      const existingUsernameUser = await this.userModel.findOne({
        username: dto.username,
        _id: { $ne: id },
      });
      if (existingUsernameUser)
        throw new BadRequestException(
          `Username '${dto.username}' is already taken`,
        );
    }

    Object.assign(user, dto);
    await user.save();

    return user.toObject({ versionKey: false });
  }

  async updatePassword(
    id: string,
    dto: UpdatePasswordDto,
  ): Promise<{ message: string }> {
    const { currentPassword, newPassword } = dto;

    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException(`User with id ${id} not found`);

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch)
      throw new BadRequestException('Current password is incorrect');

    const isSame = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSame)
      throw new BadRequestException(
        'New password must differ from the old one',
      );

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    return { message: 'Password updated successfully' };
  }

  // async create(data: {
  //   email: string;
  //   username: string;
  //   passwordHash: string;
  // }) {
  //   try {
  //     return await this.userModel.create({
  //       email: data.email.toLowerCase(),
  //       username: data.username.trim(),
  //       passwordHash: data.passwordHash,
  //     });
  //   } catch (e: any) {
  //     if (e?.code === 11000)
  //       throw new ConflictException('Email or username already in use');
  //     throw e;
  //   }
  // }

  // async updateProfileMe(
  //   userId: string,
  //   patch: { email?: string; username?: string },
  // ) {
  //   const doc = await this.userModel.findById(userId);
  //   if (!doc) throw new NotFoundException('User not found');

  //   if (patch.email) doc.email = patch.email.toLowerCase();
  //   if (patch.username) doc.username = patch.username.trim();

  //   try {
  //     await doc.save();
  //     return doc;
  //   } catch (e: any) {
  //     if (e?.code === 11000)
  //       throw new ConflictException('Email or username already in use');
  //     throw e;
  //   }
  // }

  // Admin
  async list(params: {
    q?: string;
    role?: 'user' | 'admin';
    limit?: number;
    offset?: number;
  }) {
    const where: FilterQuery<UserDocument> = {};
    if (params.role) where.role = params.role;
    if (params.q) {
      const q = params.q.trim();
      where.$or = [
        { email: { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } },
      ];
    }
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);

    const [items, total] = await Promise.all([
      this.userModel
        .find(where)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(where),
    ]);

    return { items, total, limit, offset };
  }

  async changeRole(id: string, role: 'user' | 'admin') {
    const doc = await this.userModel.findByIdAndUpdate(
      id,
      { role },
      { new: true },
    );
    if (!doc) throw new NotFoundException('User not found');
    return doc;
  }

  async delete(id: string) {
    const res = await this.userModel.findByIdAndDelete(id);
    if (!res) throw new NotFoundException('User not found');
  }

  // Stats helpers (use when game ends)
  async incrementStats(userId: string, { games = 0, wins = 0 }) {
    await this.userModel.updateOne(
      { _id: userId },
      { $inc: { totalGames: games, totalWins: wins } },
    );
  }

  async updateAvatar(userId: string, fileName: string) {
    // Ensure user exist
    const user = await this.findById(userId);

    if (!user) {
      throw new UnauthorizedException();
    }

    if (user.avatarUrl) {
      // Get public id
      // It is the string just before .webp (alias_game/avatars/mrips7h8xqth6rngxwdb)
      // https://res.cloudinary.com/devidwxqr/image/upload/v1736189332/alias_game/avatars/mrips7h8xqth6rngxwdb.webp
      const publicId =
        'alias_game/avatars/' +
        user.avatarUrl.split('/').at(-1)!.split('.webp')[0];

      await this.cloudinaryService.delete(publicId);
    }

    // Path to the file
    const filePath = join(process.cwd(), 'uploads', fileName);

    const avatarUrl = await this.cloudinaryService.upload(
      filePath,
      CLOUDINARY_FOLDERS.AVATARS,
    );

    // Remove the file
    await unlink(filePath);

    // assign the url
    user.avatarUrl = avatarUrl;

    await user.save();

    return user;
  }

  async deleteAvatar(userId: string) {
    // Ensure user exist
    const user = await this.findById(userId);

    if (!user) {
      throw new UnauthorizedException();
    }

    user.avatarUrl = '';
    await user.save();

    const publicId =
      'alias_game/avatars/' +
      user.avatarUrl.split('/').at(-1)!.split('.webp')[0];

    await this.cloudinaryService.delete(publicId);
  }
}
