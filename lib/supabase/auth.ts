import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export interface AdminRequestContext {
  readonly userId: string;
  readonly userEmail: string | null;
}

export async function getAdminRequestContext(): Promise<AdminRequestContext | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: () => {},
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('[isAdminRequest] Supabase profile query error:', profileError);
      return null;
    }

    if (profile?.role !== 'admin') {
      return null;
    }

    return {
      userId: user.id,
      userEmail: user.email ?? null,
    };
  } catch (error) {
    console.error('[isAdminRequest] unexpected error:', error);
    return null;
  }
}

export async function isAdminRequest(): Promise<boolean> {
  return (await getAdminRequestContext()) !== null;
}

export interface VolunteerRequestContext {
  readonly userId: string;
  readonly userEmail: string | null;
  readonly role: 'admin' | 'volunteer';
}

export async function getVolunteerRequestContext(): Promise<VolunteerRequestContext | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: () => {},
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('[getVolunteerRequestContext] Supabase profile query error:', profileError);
      return null;
    }

    if (profile?.role !== 'volunteer' && profile?.role !== 'admin') {
      return null;
    }

    return {
      userId: user.id,
      userEmail: user.email ?? null,
      role: profile.role as 'admin' | 'volunteer',
    };
  } catch (error) {
    console.error('[getVolunteerRequestContext] unexpected error:', error);
    return null;
  }
}

export async function isVolunteerRequest(): Promise<boolean> {
  return (await getVolunteerRequestContext()) !== null;
}
