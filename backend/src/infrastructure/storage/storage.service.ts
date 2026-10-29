import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly provider: string;
  private readonly localBasePath: string;

  constructor(private readonly config: ConfigService) {
    this.provider = config.get<string>('storage.provider', 'local');
    this.localBasePath = path.resolve(
      config.get<string>('storage.localPath', './uploads'),
    );
  }

  async upload(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    folder = 'general',
  ): Promise<string> {
    const ext = path.extname(originalName);
    const filename = `${uuidv4()}${ext}`;
    const relativePath = `${folder}/${filename}`;

    if (this.provider === 'local') {
      const dir = path.join(this.localBasePath, folder);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, filename), buffer);
      return `/uploads/${relativePath}`;
    }

    // S3 / GCS would go here
    throw new Error(`Storage provider '${this.provider}' not implemented`);
  }

  async delete(filePath: string): Promise<void> {
    if (this.provider === 'local') {
      const fullPath = path.join(this.localBasePath, filePath.replace('/uploads/', ''));
      await fs.unlink(fullPath).catch(() => {});
    }
  }

  async getSignedUrl(filePath: string, expiresInSeconds = 3600): Promise<string> {
    if (this.provider === 'local') return filePath;
    throw new Error('Signed URLs only available for cloud storage providers');
  }
}
