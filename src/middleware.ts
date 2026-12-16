import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const { user, response } = await updateSession(request);
  const pathname = request.nextUrl.pathname;
  const url = request.nextUrl.clone();

  // 1. If it's a customer route or order route, do not require auth
  const pathParts = pathname.split('/').filter(Boolean);
  
  // Exclude old QR route format: /[cafe-slug]/[table-number]
  if (pathParts.length === 2 && pathParts[0] !== 'admin' && pathParts[0] !== 'login' && pathParts[0] !== 'order') {
    return response;
  }

  // Exclude new QR token routes: /table/[token], /order/[publicToken], /order-status
  if (pathname.startsWith('/table/') || pathname.startsWith('/order/') || pathname === '/order-status') {
    return response;
  }

  // 2. Admin Route Protection
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!user) {
      url.pathname = '/admin/login';
      return NextResponse.redirect(url);
    }
  }

  // If logged in admin visits login page, redirect to orders
  if (pathname === '/admin/login' && user) {
    url.pathname = '/admin/orders';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};