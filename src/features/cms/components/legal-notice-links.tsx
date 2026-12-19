import Link from 'next/link';
import type { PublishedLegalLink } from '../types';

export function LegalNoticeLinks({ links }: { links: PublishedLegalLink[] }) {
  if (links.length === 0) return null;

  return (
    <p className="mt-4 text-center text-xs text-muted-foreground">
      By continuing, you agree to our{' '}
      {links.map((item, idx) => (
        <span key={item.slug}>
          {idx > 0 ? ' and ' : ''}
          <Link
            href={`/pages/${encodeURIComponent(item.slug)}`}
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            {item.title}
          </Link>
        </span>
      ))}
      .
    </p>
  );
}
