import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { TRUSTED_PROXIES } from './common/trusted-proxies.js';
import { EnvironmentVariables } from './config/environment.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<EnvironmentVariables>);
  const logger = new Logger('Bootstrap');

  app.set('trust proxy', TRUSTED_PROXIES);
  app.use(cookieParser());
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
        },
      },
    }),
  );
  app.enableCors({
    origin: config
      .getOrThrow('CORS_ORIGINS')
      .split(',')
      .map((origin: string) => origin.trim())
      .filter(Boolean),
    credentials: true,
  });
  app.setGlobalPrefix(config.getOrThrow('API_PREFIX'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('BRAIN API')
    .setDescription(
      'API REST centrale de BRAIN — Your Personal Project Manager.',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs/json' });

  const port = config.getOrThrow('PORT');
  await app.listen(port, '0.0.0.0');
  logger.log(`BRAIN API disponible sur le port ${port}. Documentation : /docs`);
}

await bootstrap();
