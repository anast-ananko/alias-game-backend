import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
  Request,
  UseInterceptors,
  BadRequestException,
  Req,
  UploadedFile,
  Post,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards';
import { FileInterceptor } from '@nestjs/platform-express';
import { SharpPipe } from 'src/shared/pipes/sharp.pipe';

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

  @UseGuards(JwtAuthGuard)
  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('image', {
      fileFilter: (_, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  @ApiOperation({ summary: 'Update current user avatar' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Avatar image file',
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['image'],
    },
  })
  async updateAvatar(
    @Req() req: AuthRequest,
    @UploadedFile(SharpPipe) fileName: string,
  ) {
    const user = await this.users.updateAvatar(req.user._id, fileName);
    return {
      avatarUrl: user.avatarUrl,
    };
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @Delete('me/avatar')
  @ApiOperation({ summary: 'Delete current user avatar' })
  async deleteAvatar(@Req() req: AuthRequest) {
    await this.users.deleteAvatar(req.user._id);
  }

  // Admin endpoints (ADMIN CRUD)
  // 1. admin/users (list())
  // 2. admin/users/:id/role (changeRole())
  // 3. admin/users/:id (delete())
}
