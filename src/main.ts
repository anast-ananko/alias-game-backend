import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { cors: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const cfg = app.get(ConfigService);
  const port = cfg.getOrThrow<number>('app.port');

  const docConfig = new DocumentBuilder()
    .setTitle('Alias API')
    .setDescription('Alias game backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const doc = SwaggerModule.createDocument(app, docConfig);
  SwaggerModule.setup('api/docs', app, doc);

  await app.listen(port);
  console.log(`API ready on http://localhost:${port}`);
}
bootstrap().catch((err) => {
  console.error('Fatal bootstrap error: ', err);
  process.exit(1);
});
