process.env.DATABASE_URL =
  'postgresql://brain:test@localhost:5432/brain_test?schema=public';
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET =
  'brain-test-access-secret-with-at-least-32-characters';
process.env.COOKIE_SECURE = 'false';
