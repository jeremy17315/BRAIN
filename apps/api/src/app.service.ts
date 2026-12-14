import { Injectable } from '@nestjs/common';
import { ApiInfo } from '@brain/shared';

@Injectable()
export class AppService {
  getInfo(): ApiInfo {
    return {
      name: 'BRAIN API',
      version: process.env.npm_package_version ?? '0.1.0',
      documentation: '/docs',
    };
  }
}
