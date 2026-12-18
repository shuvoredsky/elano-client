'use client';

import dynamic from 'next/dynamic';

const AppToaster = dynamic(
  () => import('./app-toaster').then((m) => m.AppToaster),
  { ssr: false }
);

export function LazyToaster() {
  return <AppToaster />;
}
