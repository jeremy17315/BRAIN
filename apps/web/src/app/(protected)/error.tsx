'use client';

import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function ProtectedError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="w-full max-w-lg space-y-5">
        <Alert variant="destructive" className="bg-white">
          <AlertCircle />
          <AlertTitle>Impossible de vérifier votre session</AlertTitle>
          <AlertDescription>
            L’API ne répond pas correctement. Aucune donnée de compte n’a été affichée.
          </AlertDescription>
        </Alert>
        <div className="flex gap-3">
          <Button onClick={reset}>Réessayer</Button>
          <Button variant="outline" render={<Link href="/login" />}>
            Retour à la connexion
          </Button>
        </div>
      </div>
    </main>
  );
}
