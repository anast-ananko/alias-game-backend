import {
  Catch,
  ArgumentsHost,
  ExceptionFilter,
  BadRequestException,
  NotFoundException,
  ConflictException,
  HttpException,
} from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

type WsErrorPayload = Record<string, unknown> | undefined;

@Catch()
export class WebSocketExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();
    const wsData: WsErrorPayload = host.switchToWs().getData();

    let message = 'Internal server error';
    const status = 'error';

    if (exception instanceof WsException) {
      const error = exception.getError();
      if (typeof error === 'string') {
        message = error;
      } else if (error && typeof error === 'object' && 'message' in error) {
        const msg = (error as { message?: string }).message;
        if (msg) message = msg;
      }
    }
    else if (
      exception instanceof HttpException ||
      exception instanceof BadRequestException ||
      exception instanceof ConflictException ||
      exception instanceof NotFoundException
    ) {
      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = response;
      } else if (
        response &&
        typeof response === 'object' &&
        'message' in response
      ) {
        const msg = (response as { message?: string | string[] }).message;
        if (Array.isArray(msg)) {
          message = msg.join(', ');
        } else if (typeof msg === 'string') {
          message = msg;
        }
      }
    }
    else if (exception instanceof Error) {
      message = exception.message;
    }

    if (client && client.emit) {
      client.emit('ws-error', { status, message, payload: wsData });
    }

    console.error('WebSocket error:', exception);
  }
}
