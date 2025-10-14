import { Injectable } from '@nestjs/common';
import natural from 'natural';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
