import { redirect } from 'next/navigation';
import AdminStatsClient from './AdminStatsClient';
import { getAdminRequestContext } from '@/lib/supabase/auth';

interface AnalysisStats {
  totalAnalyses: number;
  analysesByType: Record<string, number>;
  analysesByRisk: Record<string, number>;
  averageSuspicionScore: number;
  topScamTypes: Array<{ type: string; count: number }>;
  analysesTrend: Array<{ date: string; count: number }>;
  uniqueIPs: number;
}

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

async function fetchStatsOnServer(): Promise<AnalysisStats | null> {
  try {
    // Appel direct à l'API sans passer par fetch (on est côté serveur)
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000';
    
    const response = await fetch(`${baseUrl}/api/admin/analysis-stats`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });

    if (!response.ok) {
      console.error('Stats API error:', response.status);
      return null;
    }

    const data: ApiResponse<AnalysisStats> = await response.json();
    return data.data ?? null;
  } catch (error) {
    console.error('Failed to fetch stats on server:', error);
    return null;
  }
}

export default async function AdminStatsPage() {
  // Vérifier l'admin côté serveur
  const adminContext = await getAdminRequestContext();
  if (!adminContext) {
    redirect('/admin/login');
  }

  // Fetch les stats côté serveur
  const initialStats = await fetchStatsOnServer();

  return <AdminStatsClient initialStats={initialStats} />;
}
