'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { safeImageSrc } from '@/lib/security/url';
import { cn } from '@/lib/utils';

export interface SafeImageProps extends Omit<ImageProps, 'src' | 'alt'> {
  src: string | null | undefined;
  alt: string;
  fallbackText?: string;
  fallbackClassName?: string;
}

export function SafeImage({
  src,
  alt,
  fallbackText,
  fallbackClassName,
  className,
  ...rest
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validated = safeImageSrc(src);

  if (!validated || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex items-center justify-center bg-surface text-xs font-medium tracking-wider text-muted-foreground uppercase',
          rest.fill ? 'absolute inset-0 h-full w-full' : 'h-full w-full',
          fallbackClassName,
          className
        )}
      >
        <span>{fallbackText || alt.slice(0, 2)}</span>
      </div>
    );
  }

  return (
    <Image
      src={validated}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
