import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { clearHistory, deleteHistoryEntry, getHistoryEntry, listHistoryEntries } from '@/db/history-repository';

const HISTORY_QUERY_KEY = ['history'];

export function useHistoryQuery() {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: HISTORY_QUERY_KEY,
    queryFn: () => listHistoryEntries(db),
  });
}

export function useHistoryEntryQuery(id: string | undefined) {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: [...HISTORY_QUERY_KEY, id],
    queryFn: () => getHistoryEntry(db, id as string),
    enabled: Boolean(id),
  });
}

export function useDeleteHistoryEntryMutation() {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteHistoryEntry(db, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HISTORY_QUERY_KEY }),
  });
}

export function useClearHistoryMutation() {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => clearHistory(db),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HISTORY_QUERY_KEY }),
  });
}
