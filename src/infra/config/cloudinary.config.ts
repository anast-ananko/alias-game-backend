import { v2 as cloudinary, ConfigOptions } from 'cloudinary';
import { ConfigService } from '@nestjs/config';
import { AppConfigShape } from './app.config';

export const createCloudinaryConfig = (
  configService: ConfigService<AppConfigShape>,
) => {
  const cloudinaryConfig: ConfigOptions = {
    cloud_name: configService.get('CLOUDINARY_CLOUD_NAME'),
    api_key: configService.get('CLOUDINARY_API_KEY'),
    api_secret: configService.get('CLOUDINARY_API_SECRET'),
  };

  cloudinary.config(cloudinaryConfig);

  return cloudinary;
};
