import { useMutation } from '@tanstack/react-query';

import { getOrCreateDeviceId } from '@/device/device-id';
import type { ReportInput } from '@/domain/report-types';
import { submitReport } from './client';

export function useReportMutation() {
  return useMutation<{ message: string }, Error, ReportInput>({
    mutationFn: async (input: ReportInput) => {
      const deviceId = await getOrCreateDeviceId();
      return submitReport({ ...input, deviceId });
    },
  });
}
