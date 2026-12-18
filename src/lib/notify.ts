import { toast } from 'sonner';

export interface NotifyOptions {
  id?: string;
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

function makeDedupeId(kind: string, message: string, explicitId?: string): string {
  return explicitId ?? `diano:${kind}:${message.toLowerCase().slice(0, 64)}`;
}

/**
 * Consistent Sonner notification helper with automatic toast-id deduplication.
 * Use ONLY for user-initiated actions and online/offline transitions (never passive page loads).
 */
export const notify = {
  success(message: string, options: NotifyOptions = {}) {
    return toast.success(message, {
      id: makeDedupeId('success', message, options.id),
      description: options.description,
      duration: options.duration ?? 3500,
      action: options.action,
    });
  },

  error(message: string, options: NotifyOptions = {}) {
    return toast.error(message, {
      id: makeDedupeId('error', message, options.id),
      description: options.description,
      duration: options.duration ?? 4500,
      action: options.action,
    });
  },

  info(message: string, options: NotifyOptions = {}) {
    return toast.info(message, {
      id: makeDedupeId('info', message, options.id),
      description: options.description,
      duration: options.duration ?? 3500,
      action: options.action,
    });
  },

  promise<T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string }
  ) {
    return toast.promise(promise, {
      loading: messages.loading,
      success: messages.success,
      error: messages.error,
    });
  },
};
