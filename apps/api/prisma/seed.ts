import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { isEmail } from 'class-validator';

const prisma = new PrismaClient();

const INITIAL_CATEGORIES = [
  { name: 'Développement informatique', color: '#2563EB', icon: 'code' },
  { name: 'Entrepreneuriat', color: '#7C3AED', icon: 'briefcase' },
  { name: 'Formation et apprentissage', color: '#0891B2', icon: 'book' },
  { name: 'Projets professionnels', color: '#4F46E5', icon: 'building' },
  { name: 'Projets personnels', color: '#DB2777', icon: 'home' },
  { name: 'Innovation et recherche', color: '#059669', icon: 'lightbulb' },
  { name: 'Autres', color: '#64748B', icon: 'folder' },
];

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Variable ${name} requise pour créer le propriétaire initial.`,
    );
  }
  return value;
}

async function createOwner(): Promise<void> {
  const email = required('SEED_OWNER_EMAIL').toLowerCase();
  const password = required('SEED_OWNER_PASSWORD');
  const firstName = required('SEED_OWNER_FIRST_NAME');

  if (!isEmail(email)) {
    throw new Error('SEED_OWNER_EMAIL doit être une adresse email valide.');
  }
  if (
    password.length < 12 ||
    password.length > 128 ||
    !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password)
  ) {
    throw new Error(
      'SEED_OWNER_PASSWORD doit contenir 12 à 128 caractères, une majuscule, une minuscule et un chiffre.',
    );
  }

  let user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    console.log(
      `Utilisateur ${email} déjà présent : profil et mot de passe inchangés.`,
    );
  } else {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName: process.env.SEED_OWNER_LAST_NAME?.trim() || null,
        locale: process.env.SEED_OWNER_LOCALE?.trim() || 'fr-FR',
        timezone: process.env.SEED_OWNER_TIMEZONE?.trim() || 'UTC',
      },
    });
    console.log(`Propriétaire initial créé : ${user.email} (${user.id}).`);
  }

  const categories = await prisma.category.createMany({
    data: INITIAL_CATEGORIES.map((category) => ({
      ...category,
      userId: user.id,
    })),
    skipDuplicates: true,
  });
  console.log(
    `${categories.count} catégorie(s) initiale(s) ajoutée(s), aucune catégorie existante modifiée.`,
  );
}

try {
  await createOwner();
} finally {
  await prisma.$disconnect();
}
