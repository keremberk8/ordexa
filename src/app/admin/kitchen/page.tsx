'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getOrdersByCafe, updateOrderStatusForCafe, getOrderHistoryByCafe, OrderAdminSelect } from '@/lib/db/services/orderService';
import { ORDER_STATUSES } from '@/lib/db/validators/order.schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

function KitchenContent() {
  const searchParams = useSearchParams();
  const branchId = searchParams.get('branch_id');
  
  const [orders, setOrders] = useState<OrderAdminSelect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!branchId) {
        setLoading(false);
        setError("Kafe bilgisi bulunamadı");
        return;
      }

      setLoading(true);
      
      const ordersResult = await getOrdersByCafe(branchId);
      
      if (ordersResult.ok) {
        // Filter orders for kitchen items only and exclude cancelled/completed/delivered orders
        const kitchenOrders = ordersResult.data.filter(order => {
          // Exclude cancelled, completed, and delivered orders from active view
          if (order.status === 'cancelled' || order.status === 'completed' || order.status === 'delivered') return false;
          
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
  }, [branchId]);

  // Fetch order history when tab changes to history
  useEffect(() => {
    async function fetchHistory() {
      if (!branchId || activeTab !== 'history') return;

      setHistoryLoading(true);
      const historyResult = await getOrderHistoryByCafe(branchId, 100);
      if (historyResult.ok) {
        // Filter history for kitchen orders only
        const kitchenHistory = historyResult.data.filter((order: any) => {
          if (!order.items) return false;
          return order.items.some((item: any) => {
            return item.product_department === 'kitchen' || !item.product_department;
          });
        });
        setOrderHistory(kitchenHistory);
      }
      setHistoryLoading(false);
    }

    fetchHistory();
  }, [branchId, activeTab]);

  // Setup realtime subscription
  useEffect(() => {
    if (branchId) {
      const supabase = createClient();
      const ordersChannel = supabase
        .channel('orders-kitchen')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `branch_id=eq.${branchId}`,
        }, async (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const ordersResult = await getOrdersByCafe(branchId);
            if (ordersResult.ok) {
              const kitchenOrders = ordersResult.data.filter(order => {
                // Exclude cancelled, completed, and delivered orders from active view
                if (order.status === 'cancelled' || order.status === 'completed' || order.status === 'delivered') return false;
                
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
  }, [branchId]);

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    if (!branchId) {
      alert("Kafe bilgisi bulunamadı");
      return;
    }

    setUpdatingOrderId(orderId);
    const result = await updateOrderStatusForCafe(branchId, orderId, { status: newStatus });
    
    if (result.ok) {
      // If order is cancelled or completed, remove from active orders list
      if (newStatus === ORDER_STATUSES.CANCELLED || newStatus === ORDER_STATUSES.COMPLETED) {
        setOrders(orders.filter(order => order.id !== orderId));
      } else {
        setOrders(orders.map(order => 
          order.id === orderId ? { ...order, status: newStatus } : order
        ));
      }
    } else {
      alert(`Hata: ${result.error.message}`);
    }
    
    setUpdatingOrderId(null);
  };

  const handleRemoveFromList = (orderId: string) => {
    setOrders(orders.filter(order => order.id !== orderId));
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
    <div className="container mx-auto px-4 py-8" style={{ overflowX: 'hidden' }}>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">🍳 Mutfak Sipariş Ekranı</h1>
          <p className="text-muted-foreground">Mutfak ürünleri için gelen siparişler</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === 'active'
                ? 'bg-orange-500 text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            Aktif Siparişler
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === 'history'
                ? 'bg-orange-500 text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            Geçmiş Siparişler
          </button>
        </div>
      </div>

      {/* Active Orders Section */}
      {activeTab === 'active' && (
      <>
      <div className="flex items-center justify-between mb-4">
        <Badge variant="outline" className="text-lg px-4 py-2">
          {orders.filter(o => o.status !== 'cancelled' && o.status !== 'completed').length} Aktif Sipariş
        </Badge>
      </div>

      {orders.filter(o => o.status !== 'cancelled' && o.status !== 'completed').length === 0 ? (
        <Card>
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">🍳</div>
            <h3 className="text-xl font-semibold mb-2">Mutfak Siparişi Yok</h3>
            <p className="text-muted-foreground">Henüz mutfak için sipariş bulunmuyor</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.filter(o => o.status !== 'cancelled' && o.status !== 'completed').map((order) => (
            <Card key={order.id} className="border-2 border-orange-200">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Masa {order.table_id ? order.table_id.toString().slice(0, 8) : 'Bilinmiyor'}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={order.status === 'pending' ? 'destructive' : 'default'}
                      className={order.status === 'pending' ? 'bg-orange-500' : 'bg-green-500'}
                    >
                      {order.status === 'pending' ? 'Bekliyor' : order.status === 'preparing' ? 'Hazırlanıyor' : 'Hazır'}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFromList(order.id)}
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      title="Listeden Kaldır"
                    >
                      ✕
                    </Button>
                  </div>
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
      </>
      )}

      {/* History Section */}
      {activeTab === 'history' && (
      <Card>
        <CardHeader>
          <CardTitle>📜 Geçmiş Mutfak Siparişleri</CardTitle>
          <CardDescription>Tamamlanmış ve iptal edilen mutfak siparişleri</CardDescription>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="text-center py-8">
              <Skeleton className="h-8 w-full mb-4" />
              <Skeleton className="h-8 w-full mb-4" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : orderHistory.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Henüz geçmiş sipariş yok
            </div>
          ) : (
            <div className="space-y-4">
              {orderHistory.map((order) => (
                <Card key={order.id} className="border-2 border-gray-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Masa {order.table_id ? order.table_id.toString().slice(0, 8) : 'Bilinmiyor'}</CardTitle>
                      <Badge className={order.status === 'completed' ? 'bg-green-500' : 'bg-red-500'}>
                        {order.status === 'completed' ? 'Tamamlandı' : 'İptal'}
                      </Badge>
                    </div>
                    <CardDescription>
                      {new Date(order.completed_at).toLocaleString('tr-TR')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {order.items && order.items
                        .filter((item: any) => item.product_department === 'kitchen' || !item.product_department)
                        .map((item: any, index: number) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-muted rounded">
                          <div>
                            <span className="font-medium">{item.quantity}x {item.product_name}</span>
                          </div>
                          <span className="text-sm text-muted-foreground">{(item.unit_price * item.quantity).toFixed(2)} ₺</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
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
