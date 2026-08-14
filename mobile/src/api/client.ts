import type { AnalyzableType, AnalysisResult } from '@/domain/types';
import type { ReportInput } from '@/domain/report-types';
import { API_BASE_URL, API_KEY } from './env';
import { ApiError, toApiError } from './errors';

const TIMEOUT_MS = 15_000;

interface SuccessEnvelope<T> {
  readonly success: true;
  readonly data: T;
}

interface ErrorEnvelope {
  readonly success: false;
  readonly error: string;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (cause) {
    if (controller.signal.aborted) throw new ApiError('timeout', cause);
    throw new ApiError('network', cause);
  } finally {
    clearTimeout(timeout);
  }

  const json = (await response.json().catch(() => null)) as SuccessEnvelope<T> | ErrorEnvelope | null;

  if (!response.ok || !json?.success) {
    throw toApiError(response.status);
  }

  return json.data;
}

interface AnalyzeRequestBody {
  readonly type: AnalyzableType;
  readonly value: string;
  readonly context?: string;
}

export function analyzeValue(body: AnalyzeRequestBody): Promise<AnalysisResult> {
  return postJson<AnalysisResult>('/api/sdk/v1/analyze', body);
}

interface ReportRequestBody extends ReportInput {
  readonly deviceId: string;
}

export function submitReport(body: ReportRequestBody): Promise<{ message: string }> {
  return postJson<{ message: string }>('/api/mobile/v1/report', body);
}
