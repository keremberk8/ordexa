'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getOrdersByCafe, updateOrderStatusForCafe, OrderAdminSelect } from '@/lib/db/services/orderService';
import { ORDER_STATUSES } from '@/lib/db/validators/order.schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

function KitchenContent() {
  const searchParams = useSearchParams();
  const cafeId = searchParams.get('cafe_id');
  
  const [orders, setOrders] = useState<OrderAdminSelect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!cafeId) {
        setLoading(false);
        setError("Kafe bilgisi bulunamadı");
        return;
      }

      setLoading(true);
      
      const ordersResult = await getOrdersByCafe(cafeId);
      
      if (ordersResult.ok) {
        // Filter orders for kitchen items only
        const kitchenOrders = ordersResult.data.filter(order => {
          if (!order.items) return false;
          return order.items.some((item: any) => {
            // Check if product belongs to kitchen department
            return item.product_department === 'kitchen' || !item.product_department;
          });
        });
        setOrders(kitchenOrders);
      } else {
        setError(`${ordersResult.error.message}`);
      }
      
      setLoading(false);
    }

    fetchData();

    // Setup realtime subscription
    if (cafeId) {
      const supabase = createClient();
      const ordersChannel = supabase
        .channel('orders-kitchen')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `cafe_id=eq.${cafeId}`,
        }, async (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const ordersResult = await getOrdersByCafe(cafeId);
            if (ordersResult.ok) {
              const kitchenOrders = ordersResult.data.filter(order => {
                if (!order.items) return false;
                return order.items.some((item: any) => {
                  return item.product_department === 'kitchen' || !item.product_department;
                });
              });
              setOrders(kitchenOrders);
            }
          }
        })
        .subscribe();

      return () => {
        ordersChannel.unsubscribe();
      };
    }
  }, [cafeId]);

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    if (!cafeId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    setUpdatingOrderId(orderId);
    const result = await updateOrderStatusForCafe(cafeId, orderId, { status: newStatus });
    
    if (result.ok) {
      setOrders(orders.map(order => 
        order.id === orderId ? { ...order, status: newStatus } : order
      ));
    } else {
      alert(`Hata: ${result.error.message}`);
    }
    
    setUpdatingOrderId(null);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <Skeleton className="h-32" />
            </Card>
          ))}
        </div>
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
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">🍳 Mutfak Sipariş Ekranı</h1>
          <p className="text-muted-foreground">Mutfak ürünleri için gelen siparişler</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          {orders.length} Aktif Sipariş
        </Badge>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">🍳</div>
            <h3 className="text-xl font-semibold mb-2">Mutfak Siparişi Yok</h3>
            <p className="text-muted-foreground">Henüz mutfak için sipariş bulunmuyor</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <Card key={order.id} className="border-2 border-orange-200">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Masa {order.table_id ? order.table_id.toString().slice(0, 8) : 'Bilinmiyor'}</CardTitle>
                  <Badge 
                    variant={order.status === 'pending' ? 'destructive' : 'default'}
                    className={order.status === 'pending' ? 'bg-orange-500' : 'bg-green-500'}
                  >
                    {order.status === 'pending' ? 'Bekliyor' : order.status === 'preparing' ? 'Hazırlanıyor' : 'Hazır'}
                  </Badge>
                </div>
                <CardDescription>
                  {new Date(order.created_at).toLocaleTimeString('tr-TR')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  {order.items && order.items
                    .filter((item: any) => item.product_department === 'kitchen' || !item.product_department)
                    .map((item: any, index: number) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-muted rounded">
                      <div>
                        <span className="font-medium">{item.quantity}x {item.product_name}</span>
                        {item.special_instructions && (
                          <p className="text-xs text-muted-foreground mt-1">{item.special_instructions}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {order.special_requests && (
                  <div className="bg-yellow-50 p-3 rounded-lg mb-4">
                    <p className="text-sm font-medium">Özel İstek:</p>
                    <p className="text-sm">{order.special_requests}</p>
                  </div>
                )}
                <div className="flex gap-2">
                  {order.status === 'pending' && (
                    <Button
                      onClick={() => handleStatusUpdate(order.id, ORDER_STATUSES.PREPARING)}
                      disabled={updatingOrderId === order.id}
                      className="flex-1 bg-orange-500 hover:bg-orange-600"
                    >
                      {updatingOrderId === order.id ? '...' : 'Hazırlanıyor'}
                    </Button>
                  )}
                  {order.status === 'preparing' && (
                    <Button
                      onClick={() => handleStatusUpdate(order.id, ORDER_STATUSES.READY)}
                      disabled={updatingOrderId === order.id}
                      className="flex-1 bg-green-500 hover:bg-green-600"
                    >
                      {updatingOrderId === order.id ? '...' : 'Hazır'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function KitchenPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8"><Skeleton className="h-96" /></div>}>
      <KitchenContent />
    </Suspense>
  );
}
