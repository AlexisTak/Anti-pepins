import { create } from 'zustand';

interface PendingAnalysis {
  readonly id: string;
  readonly value: string;
}

// No persistence middleware: this is only an in-memory hand-off between screens.
const usePendingAnalysis = create<{ readonly current: PendingAnalysis | null }>(() => ({ current: null }));
let nextId = 0;

export function stageAnalysis(value: string): string {
  const id = String(++nextId);
  usePendingAnalysis.setState({ current: { id, value } });
  return id;
}

export function usePendingAnalysisValue(id: string | undefined): string | undefined {
  return usePendingAnalysis((state) => state.current?.id === id ? state.current?.value : undefined);
}
