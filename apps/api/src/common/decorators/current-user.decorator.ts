import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserProfile } from '@brain/shared';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserProfile => {
    return context.switchToHttp().getRequest<AuthenticatedRequest>()
      .user as UserProfile;
  },
);

export const CurrentSessionId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    return context.switchToHttp().getRequest<AuthenticatedRequest>()
      .sessionId as string;
  },
);
