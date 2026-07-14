import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieToSet = Parameters<NonNullable<CookieMethodsServer['setAll']>>[0][number];

const ADMIN_PREFIX = '/admin';
const ADMIN_API_PREFIX = '/api/admin';
const ADMIN_LOGIN_PATH = '/admin/login';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminApiPath = pathname.startsWith(ADMIN_API_PREFIX);
  const isProtected =
    (pathname.startsWith(ADMIN_PREFIX) && pathname !== ADMIN_LOGIN_PATH) || isAdminApiPath;

  if (!isProtected) return NextResponse.next();

  // Les routes API renvoient 401 JSON au lieu d'une redirection vers le login
  const unauthorized = () =>
    NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // 🛡️ 1. BOT PROTECTION (Vercel BotID)
  const botScore = request.headers.get('x-vercel-bot-score');
  const isBot = request.headers.get('x-vercel-bot') === '1';

  if (isBot || (botScore && Number(botScore) < 30)) {
    return new NextResponse('Bot detected', { status: 403 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isAdminApiPath) return unauthorized();
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ADMIN_LOGIN_PATH;
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      if (isAdminApiPath) return unauthorized();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = ADMIN_LOGIN_PATH;
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('Proxy profile lookup error:', profileError);
      if (isAdminApiPath) return unauthorized();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = ADMIN_LOGIN_PATH;
      return NextResponse.redirect(loginUrl);
    }

    if (profile?.role !== 'admin') {
      if (isAdminApiPath) return unauthorized();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = ADMIN_LOGIN_PATH;
      loginUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(loginUrl);
    }
  } catch (err) {
    console.error('Proxy auth error:', err);
    if (isAdminApiPath) return unauthorized();
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ADMIN_LOGIN_PATH;
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*'],
};