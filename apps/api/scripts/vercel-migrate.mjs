import { execFileSync } from 'node:child_process';

// Appelé par le build Vercel : la base de production suit le code publié.
// Un déploiement de prévisualisation ne doit jamais la modifier.
if (process.env.VERCEL_ENV === 'production') {
  // Prisma pose un verrou de session, impossible à travers le pooler de Neon.
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  execFileSync('prisma', ['migrate', 'deploy'], {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
