'use client';

import { useEffect, useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { notify } from '@/lib/notify';

/**
 * Mounts Sonner Toaster once + listens for browser offline/online state changes.
 * Positioned bottom-center on mobile (above MobileBottomNav) and top-right on desktop.
 */
export function AppToaster() {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const handleOffline = () => {
      notify.error(UI_STRINGS.errors.networkOffline, {
        id: 'diano:network-status',
        duration: 6000,
      });
    };
    const handleOnline = () => {
      notify.success(UI_STRINGS.errors.networkRestored, {
        id: 'diano:network-status',
        duration: 3000,
      });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <Toaster
      position={isDesktop ? 'top-right' : 'bottom-center'}
      offset={isDesktop ? 16 : 72}
      closeButton
    />
  );
}
