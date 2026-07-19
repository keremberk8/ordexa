'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getTableByCafeSlugAndTableNumber } from '@/lib/db/services/cafeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export const dynamic = 'force-dynamic';

export default function RedirectLegacyQrPage() {
  const params = useParams();
  const router = useRouter();
  const cafeSlug = params['cafe-slug'] as string;
  const tableNumber = params['table-number'] as string;
  
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function redirectFlow() {
      try {
        const result = await getTableByCafeSlugAndTableNumber(cafeSlug, tableNumber);
        
        if (!result.ok || !result.data) {
          setError('Geçersiz veya kullanım dışı QR kod');
          return;
        }

        // Redirect to new token-based URL
        router.replace(`/order/${result.data.public_token}`);
      } catch (err) {
        console.error('Redirect error:', err);
        setError('Geçersiz veya kullanım dışı QR kod');
      }
    }

    if (cafeSlug && tableNumber) {
      redirectFlow();
    }
  }, [cafeSlug, tableNumber, router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle className="text-xl text-red-600">⚠️ Bağlantı Hatası</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md text-center p-6 space-y-4">
        <Skeleton className="h-8 w-3/4 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
        <p className="text-muted-foreground text-sm">Menüye yönlendiriliyorsunuz, lütfen bekleyin...</p>
      </Card>
    </div>
  );
}
