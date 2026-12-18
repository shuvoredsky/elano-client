'use client';

import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { cn } from '@/lib/utils';

export interface QueryErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function QueryErrorState({
  title = UI_STRINGS.errors.genericErrorTitle,
  message = UI_STRINGS.errors.genericErrorDescription,
  onRetry,
  className,
}: QueryErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-border bg-card px-6 py-10 text-center',
        className
      )}
    >
      <AlertCircle className="mb-3 h-6 w-6 text-destructive" strokeWidth={1.5} aria-hidden="true" />
      <h3 className="font-serif text-xl font-medium text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          {UI_STRINGS.errors.retry}
        </Button>
      ) : null}
    </div>
  );
}
