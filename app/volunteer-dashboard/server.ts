import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import { type cookies } from 'next/headers';

type CookieStore = Awaited<ReturnType<typeof cookies>>;
type CookieToSet = Parameters<NonNullable<CookieMethodsServer['setAll']>>[0][number];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    '[Supabase] Missing env variables: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.'
  );
}

const supabaseUrl: string = SUPABASE_URL;
const supabaseAnonKey: string = SUPABASE_ANON_KEY;

export function createSupabaseVolunteerClient(cookieStore: CookieStore) {
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });
}

export async function getVolunteerUser(cookieStore: CookieStore) {
  const supabase = createSupabaseVolunteerClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getVolunteerProfile(cookieStore: CookieStore, userId: string) {
  const supabase = createSupabaseVolunteerClient(cookieStore);
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching volunteer profile:', error);
    return null;
  }

  return data;
}
