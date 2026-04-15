import { getAdminRequestContext } from '@/lib/supabase/auth';
import { redirect } from 'next/navigation';
import { fetchAnalysisStats } from '@/lib/admin/stats';
import AdminStatsClient from './AdminStatsClient';

export default async function AdminStatsPage() {
  const adminContext = await getAdminRequestContext();
  
  if (!adminContext) {
    redirect('/admin/login');
  }

  const initialStats = await fetchAnalysisStats();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminStatsClient initialStats={initialStats} />
      </div>
    </div>
  );
}
