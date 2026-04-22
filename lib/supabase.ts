import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('[Supabase] Variables NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY manquantes en production');
  }
}

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        // Ce client est uniquement utilisé pour le Realtime (canaux broadcast/presence).
        // La session est gérée côté serveur via cookies (@supabase/ssr).
        // On désactive le refresh automatique pour éviter l'erreur
        // "Invalid Refresh Token: Refresh Token Not Found" au démarrage.
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    })
  : {
      auth: {},
      from: () => ({ select: () => [], insert: () => [], update: () => [], delete: () => [] }),
      channel: () => {
        const channel = {
          subscribe: () => channel,
          send: () => true,
          on: () => channel
        };
        return channel;
      }
    } as unknown as ReturnType<typeof createClient<Database>>;