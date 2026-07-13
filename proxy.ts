import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieToSet = Parameters<NonNullable<CookieMethodsServer['setAll']>>[0][number];

const ADMIN_PREFIX = '/admin';
const ADMIN_API_PREFIX = '/api/admin';
const VOLUNTEER_PREFIX = '/volunteer-dashboard';
const ADMIN_LOGIN_PATH = '/admin/login';
const VOLUNTEER_LOGIN_PATH = '/volunteer/login';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminApiPath = pathname.startsWith(ADMIN_API_PREFIX);
  const isAdminPath =
    (pathname.startsWith(ADMIN_PREFIX) && pathname !== ADMIN_LOGIN_PATH) || isAdminApiPath;
  const isVolunteerPath = pathname.startsWith(VOLUNTEER_PREFIX) && pathname !== VOLUNTEER_LOGIN_PATH;
  const isProtected = isAdminPath || isVolunteerPath;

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
    loginUrl.pathname = isAdminPath ? ADMIN_LOGIN_PATH : VOLUNTEER_LOGIN_PATH;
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
      loginUrl.pathname = isAdminPath ? ADMIN_LOGIN_PATH : VOLUNTEER_LOGIN_PATH;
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
      loginUrl.pathname = isAdminPath ? ADMIN_LOGIN_PATH : VOLUNTEER_LOGIN_PATH;
      return NextResponse.redirect(loginUrl);
    }

    // Check role permissions
    const requiredRole = isAdminPath ? 'admin' : 'volunteer';
    const isAuthorized = 
      (isAdminPath && profile?.role === 'admin') ||
      (isVolunteerPath && profile?.role === 'volunteer');

    if (!isAuthorized) {
      if (isAdminApiPath) return unauthorized();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = isAdminPath ? ADMIN_LOGIN_PATH : VOLUNTEER_LOGIN_PATH;
      loginUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(loginUrl);
    }
  } catch (err) {
    console.error('Proxy auth error:', err);
    if (isAdminApiPath) return unauthorized();
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = isAdminPath ? ADMIN_LOGIN_PATH : VOLUNTEER_LOGIN_PATH;
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*', '/volunteer-dashboard', '/volunteer-dashboard/:path*', '/volunteer', '/volunteer/:path*'],
};