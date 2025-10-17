import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../infra/database/schemas/user.schema';
import * as bcrypt from 'bcryptjs';
import { SignUpDto } from './dto/signup.dto';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  private jwtService: JwtService;

  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {
    this.jwtService = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '24h' },
    });
  }

  async signUp(signUpDto: SignUpDto): Promise<{ message: string }> {
    const { email, username, password } = signUpDto;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      await this.userModel.create({
        email,
        username,
        password: hashedPassword,
      });

      return {
        message: `Your registration has been successful. Now you can log in using your username: '${username}' or email: '${email}'.`,
      };
    } catch (error) {
      if (error.code === 11000) {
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
      throw new InternalServerErrorException(
        'An unexpected error occurred during registration.',
      );
    }
  }
}
