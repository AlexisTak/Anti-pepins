import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Endpoint de diagnostic temporaire — à supprimer avant la mise en production.
 * Accessible à /api/admin/debug pour diagnostiquer les problèmes d'authentification.
 */
export async function GET(_req: NextRequest): Promise<NextResponse> {
  const result: Record<string, unknown> = {};

  // 1. Vérifier les variables d'environnement
  result.env = {
    hasSupabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    hasAnonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    hasServiceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  };

  // 2. Lire les cookies présents
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  result.cookieCount = allCookies.length;
  result.cookieNames = allCookies.map((c) => c.name);

  // 3. Tenter getUser() avec le client anon + cookies
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const supabase = createServerClient(supabaseUrl, anonKey, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError) {
      result.authError = userError.message;
    } else if (!user) {
      result.authError = 'No user found in session';
    } else {
      result.userId = user.id;
      result.userEmail = user.email;

      // 4. Tenter de lire le profil
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        result.profileError = profileError.message;
      } else {
        result.profileRole = profile?.role ?? null;
        result.isAdmin = profile?.role === 'admin';
      }
    }
  } catch (e) {
    result.authException = e instanceof Error ? e.message : String(e);
  }

  // 5. Tester une requête avec le service role
  try {
    const supabase = createServerSupabaseClient();
    const { count, error } = await supabase
      .from('contacts')
      .select('id', { count: 'exact', head: true });

    if (error) {
      result.serviceRoleError = error.message;
    } else {
      result.contactsCount = count;
    }
  } catch (e) {
    result.serviceRoleException = e instanceof Error ? e.message : String(e);
  }

  return NextResponse.json(result);
}
