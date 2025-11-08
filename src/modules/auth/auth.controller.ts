import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { RequestWithCookies } from './interfaces/request-with-cookies.interface';
import {
  LoginDto,
  LoginResponseDto,
  SignUpDto,
  SignUpResponseDto,
} from './dto';
import { RefreshResponseDto } from './dto/refresh.response.dto';
import { RolesGuard } from './guards/roles.guard';
import { Role } from './decorators';
import { Role as UserRole } from 'src/shared/roles';
import type { RequestWithUser } from './interfaces';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // --- register ---
  @ApiOperation({ summary: 'Register as a new user' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully.',
    type: SignUpResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data or duplicate username/email.',
  })
  @ApiResponse({ status: 500, description: 'Unexpected server error.' })
  @Post('signup')
  async signUp(
    @Body() signUpDto: SignUpDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignUpResponseDto> {
    const { accessToken, refreshToken, ...user } =
      await this.authService.signUp(signUpDto);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { user, accessToken };
  }

  // --- login ---
  @ApiOperation({ summary: 'Login once user has an account' })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully.',
    type: LoginResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  @ApiResponse({ status: 500, description: 'Unexpected server error.' })
  @ApiBody({ type: LoginDto })
  @HttpCode(HttpStatus.OK)
  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginResponseDto> {
    const user = req.user;

    const { accessToken, refreshToken, ...restUser } =
      await this.authService.login(user);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { user: restUser, accessToken };
  }

  // --- logout ---
  @ApiOperation({ summary: 'Logout user and clear tokens' })
  @ApiResponse({
    status: 204,
    description: 'Successfully logged out and cleared cookies.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT.',
  })
  @ApiResponse({ status: 500, description: 'Unexpected server error.' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('logout')
  async logout(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const user = req.user;

    res.clearCookie('refresh_token');

    await this.authService.logout(user._id);
  }

  // --- refresh ---
  @ApiOperation({
    summary: 'Refresh access token using refresh token from cookie',
  })
  @ApiResponse({
    status: 200,
    description: 'New access token generated.',
    type: RefreshResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'No refresh token found or invalid token.',
  })
  @ApiResponse({ status: 500, description: 'Unexpected server error.' })
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Req() req: RequestWithCookies): Promise<RefreshResponseDto> {
    const refreshToken = req.cookies['refresh_token'];

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token found');
    }

    const payload = await this.authService.verifyRefreshToken(refreshToken);
    const newAccessToken = this.authService.generateAccessToken(
      payload.sub,
      payload.role,
    );

    return { accessToken: newAccessToken };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role(UserRole.Admin)
  @Get('admin/test')
  adminProtected() {
    return 'This works only if the user is admin';
  }
}
