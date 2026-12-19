import type { HistoryEntry } from '@/db/types';

// Kept only for the orphaned legacy component during the history removal.
// No storage or queries: both public history routes now redirect to the home screen.
export function useHistoryEntryQuery(_id: string) {
  return { isPending: false, isSuccess: true, data: null } as {
    readonly isPending: boolean;
    readonly isSuccess: boolean;
    readonly data: HistoryEntry | null;
  };
}

export function useDeleteHistoryEntryMutation() {
  return { mutate: (_id: string, _options: { readonly onSuccess?: () => void }) => {} };
}
