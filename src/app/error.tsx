'use client';

import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { UI_STRINGS } from '@/lib/i18n/strings';

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="font-serif text-3xl font-medium text-foreground">
        {UI_STRINGS.errors.genericErrorTitle}
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        {UI_STRINGS.errors.genericErrorDescription}
      </p>
      <Button onClick={reset} className="mt-6">
        {UI_STRINGS.errors.retry}
      </Button>
    </Container>
  );
}
