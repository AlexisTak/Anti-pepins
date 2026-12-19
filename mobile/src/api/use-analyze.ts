import { useMutation } from '@tanstack/react-query';

import { detectType, sanitize } from '@/domain';
import type { AnalysisResult } from '@/domain/types';
import { analyzeValue } from './client';

export function useAnalyzeMutation() {
  return useMutation<AnalysisResult, Error, string>({
    gcTime: 0,
    mutationFn: async (rawValue: string) => {
      const type = detectType(rawValue);
      const value = sanitize(rawValue, type);
      return analyzeValue({ type, value });
    },
  });
}
