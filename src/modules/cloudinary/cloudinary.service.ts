import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { v2 as CloudinaryType } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor(
    @Inject('CLOUDINARY') private readonly cloudinary: typeof CloudinaryType,
  ) {}

  async upload(filePath: string, folderName: string): Promise<string> {
    try {
      const result = await this.cloudinary.uploader.upload(filePath, {
        folder: `alias_game/${folderName}`,
      });

      // Return the Cloudinary URL
      return result.secure_url;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown Cloudinary error';
      throw new BadRequestException(
        `Failed to upload to Cloudinary: ${message}`,
      );
    }
  }

  async delete(publicId: string): Promise<void> {
    try {
      await this.cloudinary.uploader.destroy(publicId);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown Cloudinary error';
      throw new BadRequestException(
        `Failed to delete from Cloudinary: ${message}`,
      );
    }
  }
}
