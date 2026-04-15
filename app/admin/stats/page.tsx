import { redirect } from 'next/navigation';
import AdminStatsClient from './AdminStatsClient';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { fetchAnalysisStats, type AnalysisStats } from '@/lib/admin/stats';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export default async function AdminStatsPage() {
  // Vérifier l'admin côté serveur
  const adminContext = await getAdminRequestContext();
  if (!adminContext) {
    redirect('/admin/login');
  }

  // Fetch les stats côté serveur (appel direct Supabase, sans HTTP)
  const initialStats = await fetchAnalysisStats();

  return <AdminStatsClient initialStats={initialStats} />;
}
