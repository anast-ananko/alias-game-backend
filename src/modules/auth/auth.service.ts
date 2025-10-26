import {
  Injectable,
  UnauthorizedException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { User } from '../../infra/database/schemas/user.schema';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { SignUpDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private jwtService: JwtService;

  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {
    // Initialize JwtService
    this.jwtService = new JwtService({
      secret: process.env.JWT_SECRET!,
      signOptions: { expiresIn: '24h' },
    });
  }

  // --- Registration ---
  async signUp(signUpDto: SignUpDto): Promise<{ message: string }> {
    const { email, username, password } = signUpDto;
    try {
      // Hash the password
      const hashedPassword = await bcrypt.hash(password, 10);

      await this.userModel.create({
        email,
        username,
        passwordHash: hashedPassword,
      });

      return {
        message: `Your registration has been successful. Now you can log in using your username: '${username}' or email: '${email}'.`,
      };
    } catch (error: any) {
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
  async login(
    loginDto: LoginDto,
  ): Promise<{ accessToken: string; refreshToken: string; message: string }> {
    const { usernameOrEmail, password } = loginDto;

    // Check if the input is an email
    const isEmail = usernameOrEmail.includes('@');

    // Find the user by either email or username
    const user = await this.userModel.findOne(
      isEmail ? { email: usernameOrEmail } : { username: usernameOrEmail },
    );

    // Check if the password matches
    const isPasswordMatched = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !isPasswordMatched) {
      throw new UnauthorizedException(
        'Invalid credentials. Please verify the inputted information.',
      );
    }

    const accessToken = this.jwtService.sign({
      id: user._id,
      username: user.username,
      email: user.email,
    });

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    user.refreshTokens.push({
      tokenHash: refreshTokenHash,
      expiresAt,
      createdAt: new Date(),
    });
    await user.save();

    return {
      accessToken,
      refreshToken,
      message: `Welcome back, ${user.username}!`,
    };
  }
}
