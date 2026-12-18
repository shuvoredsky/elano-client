'use client';

import { useEffect, useState } from 'react';
import { getCountdown, type CountdownParts } from '@/lib/date';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface FlashSaleCountdownProps {
  endsAt: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function FlashSaleCountdown({ endsAt }: FlashSaleCountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const update = () => {
      const next = getCountdown(endsAt);
      setParts(next);
      return next.isExpired;
    };

    if (update()) return;
    const timer = window.setInterval(() => {
      if (update()) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (!parts) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums">
        <span>{UI_STRINGS.home.flashSaleEndsIn}</span>
        <span>--:--:--</span>
      </span>
    );
  }

  if (parts.isExpired) {
    return (
      <span className="rounded bg-surface px-2.5 py-1 text-xs font-medium text-muted-foreground">
        {UI_STRINGS.home.flashSaleEnded}
      </span>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-2 text-xs font-medium text-foreground tabular-nums"
      aria-live="off"
    >
      <span className="text-muted-foreground">{UI_STRINGS.home.flashSaleEndsIn}</span>
      <div className="inline-flex items-center gap-1">
        {parts.days > 0 ? (
          <span className="rounded bg-primary px-2 py-1 text-primary-foreground">
            {parts.days}d
          </span>
        ) : null}
        <span className="rounded bg-primary px-2 py-1 text-primary-foreground">
          {pad2(parts.hours)}h
        </span>
        <span className="rounded bg-primary px-2 py-1 text-primary-foreground">
          {pad2(parts.minutes)}m
        </span>
        <span className="rounded bg-primary px-2 py-1 text-primary-foreground">
          {pad2(parts.seconds)}s
        </span>
      </div>
    </div>
  );
}
