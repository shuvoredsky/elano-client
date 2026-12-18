import Link from 'next/link';
import { Container } from '@/components/common/container';
import { UI_STRINGS } from '@/lib/i18n/strings';

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">404</p>
      <h1 className="mt-2 font-serif text-4xl font-medium text-foreground">
        {UI_STRINGS.errors.notFoundTitle}
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        {UI_STRINGS.errors.notFoundDescription}
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        {UI_STRINGS.errors.backToHome}
      </Link>
    </Container>
  );
}
