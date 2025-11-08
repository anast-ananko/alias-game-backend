import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createCloudinaryConfig } from 'src/infra/config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'CLOUDINARY',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        createCloudinaryConfig(configService),
    },
  ],
  exports: ['CLOUDINARY'],
})
export class CloudinaryModule {}
