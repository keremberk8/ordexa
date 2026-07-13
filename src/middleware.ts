import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = request.nextUrl.pathname;
  
  // 1. EĞER BİR MÜŞTERİ QR LİNKİYSE (/[cafe-slug]/[table-number]) ASLA VE ASLA AUTH KONTROLÜ YAPMA
  const pathParts = pathname.split('/').filter(Boolean);
  
  // Eğer url iki parçadan oluşuyorsa (Örn: /piccolo-mondo/masa-4) ve ilk parça admin/login değilse direkt geçsin
  if (pathParts.length === 2 && pathParts[0] !== 'admin' && pathParts[0] !== 'login') {
    return NextResponse.next();
  }

  // Ayrıca /order-status rotasını da muaf tut (müşteri sipariş durumunu görebilsin)
  if (pathname === '/order-status') {
    return NextResponse.next();
  }

  // 2. Sadece ve sadece admin sayfalarında auth kontrolü yap
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const authCookie = request.cookies.get('auth-token');
    
    if (!authCookie) {
      // Eğer kullanıcı giriş yapmadıysa, güvenli rotayı admin/login yap ve yönlendir
      url.pathname = '/admin/login';
      return NextResponse.redirect(url);
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};