import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3001;

  @IsString()
  @IsNotEmpty()
  API_PREFIX: string = 'api/v1';

  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS: string = 'http://localhost:3000';

  @IsInt()
  @Min(60)
  @Max(3600)
  ACCESS_TOKEN_TTL_SECONDS: number = 900;

  @IsInt()
  @Min(3600)
  @Max(31_536_000)
  REFRESH_TOKEN_TTL_SECONDS: number = 2_592_000;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  COOKIE_SECURE: boolean = false;

  @IsOptional()
  @IsString()
  COOKIE_DOMAIN?: string;

  @IsInt()
  @Min(1024)
  @Max(104857600)
  MAX_ATTACHMENT_SIZE_BYTES: number = 10_485_760;

  @IsString()
  @IsNotEmpty()
  ATTACHMENT_ALLOWED_MIME_TYPES: string =
    'image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,text/markdown,application/json,application/zip';

  @IsString()
  @IsNotEmpty()
  UPLOAD_DIR: string = './uploads';

  /** Si défini, l'API n'accepte que le serveur Web, qui envoie ce secret. */
  @IsOptional()
  @IsString()
  @MinLength(32)
  API_WEB_SECRET?: string;

  @IsIn(['development', 'test', 'production'])
  NODE_ENV: 'development' | 'test' | 'production' = 'development';
}

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const normalizedConfig = {
    ...config,
    COOKIE_SECURE:
      config.COOKIE_SECURE === true || config.COOKIE_SECURE === 'true',
  };
  const environment = plainToInstance(EnvironmentVariables, normalizedConfig, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(environment, { skipMissingProperties: false });

  if (errors.length > 0) {
    const messages = errors
      .map((error) => Object.values(error.constraints ?? {}).join(', '))
      .filter(Boolean)
      .join('; ');
    throw new Error(`Configuration invalide : ${messages}`);
  }

  return environment;
}
