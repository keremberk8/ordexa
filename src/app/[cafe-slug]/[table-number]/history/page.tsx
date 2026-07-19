'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getOrderHistoryByCafe } from '@/lib/db/services/orderService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const dynamic = 'force-dynamic';

function HistoryContent() {
  const params = useParams();
  const router = useRouter();
  const cafeSlug = params['cafe-slug'] as string;
  const tableNumber = params['table-number'] as string;

  const [cafeId, setCafeId] = useState<string | null>(null);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        // Get branch ID from URL params or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const branchIdParam = urlParams.get('branch_id');
        
        if (branchIdParam) {
          setCafeId(branchIdParam);
          setLoading(true);
          
          const result = await getOrderHistoryByCafe(branchIdParam, 50);
          
          if (result.ok) {
            // Filter orders for this table only
            const tableOrders = result.data.filter((order: any) => {
              const orderTableId = order.table_id?.toString().slice(-4);
              return orderTableId === tableNumber;
            });
            setOrderHistory(tableOrders);
          } else {
            setError(result.error.message);
          }
        } else {
          setError('Kafe bilgisi bulunamadı');
        }
      } catch (err) {
        setError('Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [tableNumber]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-1/3 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8" style={{ overflowX: 'hidden' }}>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">📜 Sipariş Geçmişi</h1>
          <p className="text-muted-foreground">Masa {tableNumber} için geçmiş siparişler</p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push(`/${cafeSlug}/${tableNumber}`)}
          className="gap-2"
        >
          ← Menüye Dön
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Geçmiş Siparişler</CardTitle>
          <CardDescription>Tamamlanmış ve iptal edilen siparişleriniz</CardDescription>
        </CardHeader>
        <CardContent>
          {orderHistory.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Henüz geçmiş siparişiniz yok
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sipariş No</TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Saat</TableHead>
                  <TableHead>Tutar</TableHead>
                  <TableHead>Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderHistory.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">#{order.order_number}</TableCell>
                    <TableCell>{new Date(order.completed_at).toLocaleDateString('tr-TR')}</TableCell>
                    <TableCell>{new Date(order.completed_at).toLocaleTimeString('tr-TR')}</TableCell>
                    <TableCell className="font-bold">{order.final_amount.toFixed(2)} ₺</TableCell>
                    <TableCell>
                      <Badge className={order.status === 'completed' ? 'bg-green-500' : 'bg-red-500'}>
                        {order.status === 'completed' ? 'Tamamlandı' : 'İptal'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <HistoryContent />
  );
}
