import type { Request } from 'express';
import type { UserProfile } from '@brain/shared';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  type: 'access';
}

export interface AuthenticatedContext {
  user: UserProfile;
  sessionId: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  sessionId?: string;
}

export interface RequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}
