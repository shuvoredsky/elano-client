'use client';

import Link from 'next/link';
import { X } from 'lucide-react';
import { useState } from 'react';
import type { AnnouncementBannerDto } from '@/features/shell/types';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { safeHref } from '@/lib/security/url';

export interface AnnouncementBarProps {
  announcements: AnnouncementBannerDto[];
}

export function AnnouncementBar({ announcements }: AnnouncementBarProps) {
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const active = announcements.find((item) => item.id !== dismissedId);

  if (!active) return null;

  const content = (
    <span className="truncate">
      {active.title}
      {active.subtitle ? <span className="ml-2 opacity-80">| {active.subtitle}</span> : null}
    </span>
  );

  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-foreground/85">
      {active.linkUrl ? (
        <Link href={safeHref(active.linkUrl, '/')} className="truncate hover:underline">
          {content}
        </Link>
      ) : (
        content
      )}
      <button
        type="button"
        onClick={() => setDismissedId(active.id)}
        aria-label={UI_STRINGS.accessibility.dismissAnnouncement}
        className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}
