import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error-class';
import { mapApiErrorToUserMessage, reportError } from '@/lib/errors';

export interface QueryMeta {
  silent?: boolean;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        reportError(error, { scope: `query:${String(query.queryKey[0] ?? 'unknown')}` });
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        const meta = mutation.options.meta as QueryMeta | undefined;
        if (!meta?.silent) {
          reportError(error, { scope: 'mutation' });
          const msg = mapApiErrorToUserMessage(error);
          void import('@/lib/notify').then(({ notify }) => notify.error(msg));
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
            return false;
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
