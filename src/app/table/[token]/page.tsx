'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { validateTableToken } from '@/lib/utils/qrToken';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export const dynamic = 'force-dynamic';

export default function TableTokenPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [branchSlug, setBranchSlug] = useState<string | null>(null);
  const [tableNumber, setTableNumber] = useState<string | null>(null);

  useEffect(() => {
    async function validateAndRedirect() {
      if (!token) {
        setError('Token bulunamadı');
        setLoading(false);
        return;
      }

      const result = await validateTableToken(token);
      
      if (result.valid && result.branchId && result.tableNumber) {
        // Get branch slug from database
        const { createClient } = await import('@/lib/supabase/client');
        const supabase = createClient();
        
        const { data: branch } = await supabase
          .from('branches')
          .select('slug')
          .eq('id', result.branchId)
          .single();
        
        if (branch) {
          setBranchSlug(branch.slug);
          setTableNumber(result.tableNumber);
          
          // Redirect to the actual menu page
          setTimeout(() => {
            router.push(`/${branch.slug}/${result.tableNumber}`);
          }, 1000);
        } else {
          setError('Şube bulunamadı');
        }
      } else {
        setError(result.error || 'Geçersiz token');
      }
      
      setLoading(false);
    }

    validateAndRedirect();
  }, [token, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-12 text-center">
            <Skeleton className="h-12 w-12 rounded-full mx-auto mb-4" />
            <Skeleton className="h-6 w-48 mx-auto mb-2" />
            <Skeleton className="h-4 w-32 mx-auto" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold mb-2">QR Kod Geçersiz</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
            >
              Ana Sayfaya Dön
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
      <Card className="max-w-md w-full mx-4">
        <CardContent className="pt-12 text-center">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-xl font-semibold mb-2">QR Kod Doğrulandı</h3>
          <p className="text-muted-foreground mb-2">
            {branchSlug} - Masa {tableNumber}
          </p>
          <p className="text-sm text-muted-foreground">
            Menüye yönlendiriliyorsunuz...
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
