import Link from 'next/link';
import { BrainCircuit } from 'lucide-react';
import { LoginForm } from '@/components/auth/login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="rounded-2xl bg-[#111c3d] p-2.5 text-white">
            <BrainCircuit className="size-6" />
          </span>
          <span>
            <span className="block text-lg font-bold tracking-[0.22em] text-[#111c3d]">BRAIN</span>
            <span className="block text-[10px] tracking-[0.14em] text-slate-500">
              YOUR PERSONAL PROJECT MANAGER
            </span>
          </span>
        </Link>
        <Card className="border-white bg-white shadow-xl shadow-slate-200/60">
          <CardHeader className="space-y-2 p-7">
            <CardTitle className="text-2xl text-[#111c3d]">Bon retour</CardTitle>
            <CardDescription>
              Connectez-vous à votre espace personnel. Les sessions sont renouvelées
              automatiquement.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-7 pb-7">
            <LoginForm />
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          Le compte initial est créé avec la commande de seed documentée, pas par une inscription
          publique.
        </p>
      </div>
    </main>
  );
}
