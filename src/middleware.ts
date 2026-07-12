import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = request.nextUrl.pathname;
  
  // Customer pages (no auth required) - these are the QR code pages
  if (pathname.match(/^\/[^/]+\/[^/]+$/) || pathname.match(/^\/[^/]+\/[^/]+\/history$/)) {
    return NextResponse.next();
  }
  
  // Admin pages (auth required)
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    // Check for auth cookie or session
    const authCookie = request.cookies.get('auth-token');
    if (!authCookie) {
      url.pathname = '/admin/login';
      return NextResponse.redirect(url);
    }
  }
  
  // Redirect root to admin login
  if (pathname === '/') {
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }
  
  // All other pages - no auth required
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
