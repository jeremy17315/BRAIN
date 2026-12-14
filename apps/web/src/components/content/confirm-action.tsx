'use client';

import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface ConfirmActionProps {
  action: (formData: FormData) => void | Promise<void>;
  confirmation?: string;
  children: ReactNode;
  variant?: 'default' | 'outline' | 'ghost' | 'destructive';
  size?: 'default' | 'sm' | 'xs' | 'lg' | 'icon';
  className?: string;
}

export function ConfirmAction({
  action,
  confirmation,
  children,
  variant = 'outline',
  size = 'sm',
  className,
}: ConfirmActionProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    if (confirmation && !window.confirm(confirmation)) {
      event.preventDefault();
    }
  }

  return (
    <form action={action} onSubmit={submit} className="inline-flex">
      <Button type="submit" variant={variant} size={size} className={className}>
        {children}
      </Button>
    </form>
  );
}
