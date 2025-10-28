import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards';

interface AuthRequest extends Request {
  user: {
    _id: string;
    role: string;
  };
}

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'Current user profile returned successfully',
  })
  getMe(@Request() req: AuthRequest) {
    return this.users.getById(req.user._id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile updated successfully',
  })
  updateMe(@Request() req: AuthRequest, @Body() dto: UpdateUserDto) {
    return this.users.update(req.user._id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/password')
  @ApiOperation({ summary: 'Update user password' })
  @ApiResponse({ status: 200, description: 'Password updated successfully' })
  async updatePassword(
    @Request() req: AuthRequest,
    @Body() dto: UpdatePasswordDto,
  ) {
    return this.users.updatePassword(req.user._id, dto);
  }

  // Admin endpoints (ADMIN CRUD)
  // 1. admin/users (list())
  // 2. admin/users/:id/role (changeRole())
  // 3. admin/users/:id (delete())
}
