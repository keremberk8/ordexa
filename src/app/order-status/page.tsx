'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ORDER_STATUSES } from '@/lib/db/validators/order.schema';
import { createReview } from '@/lib/db/services/reviewService';

export const dynamic = 'force-dynamic';

function OrderStatusContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('order_id');
  const branchId = searchParams.get('branch_id');
  const tableId = searchParams.get('table_id');
  const branchSlug = searchParams.get('branch_slug');
  const tableNumber = searchParams.get('table_number');
  
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    if (!orderId || !branchId) {
      setError('Sipariş bilgisi bulunamadı');
      setLoading(false);
      return;
    }

    const supabase = createClient();

    // Fetch initial order
    const fetchOrder = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (error) {
        setError('Sipariş yüklenemedi');
      } else {
        setOrder(data);
      }
      setLoading(false);
    };

    fetchOrder();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder(payload.new);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [orderId, branchId]);

  const getStatusStep = (status: string) => {
    switch (status) {
      case ORDER_STATUSES.PENDING:
        return 1;
      case ORDER_STATUSES.PREPARING:
      case ORDER_STATUSES.READY:
        return 2;
      case ORDER_STATUSES.SERVED:
      case ORDER_STATUSES.COMPLETED:
        return 3;
      default:
        return 1;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case ORDER_STATUSES.PENDING:
        return 'Sipariş Alındı';
      case ORDER_STATUSES.PREPARING:
        return 'Hazırlanıyor';
      case ORDER_STATUSES.READY:
        return 'Hazır';
      case ORDER_STATUSES.SERVED:
        return 'Masanıza Geliyor!';
      case ORDER_STATUSES.COMPLETED:
        return 'Tamamlandı';
      default:
        return 'Bilinmiyor';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case ORDER_STATUSES.PENDING:
        return '🕒';
      case ORDER_STATUSES.PREPARING:
        return '☕';
      case ORDER_STATUSES.READY:
        return '✅';
      case ORDER_STATUSES.SERVED:
        return '🚀';
      case ORDER_STATUSES.COMPLETED:
        return '🎉';
      default:
        return '📋';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case ORDER_STATUSES.PENDING:
        return 'bg-yellow-500';
      case ORDER_STATUSES.PREPARING:
        return 'bg-blue-500';
      case ORDER_STATUSES.READY:
        return 'bg-green-500';
      case ORDER_STATUSES.SERVED:
        return 'bg-purple-500';
      case ORDER_STATUSES.COMPLETED:
        return 'bg-green-600';
      default:
        return 'bg-gray-500';
    }
  };

  const handleReviewSubmit = async () => {
    if (!branchId || rating === 0) {
      alert('Lütfen bir puan seçin');
      return;
    }

    const result = await createReview({
      branchId,
      orderId: orderId || undefined,
      tableId: tableId || undefined,
      rating,
      comment,
    });

    if (result.ok) {
      setReviewSubmitted(true);
      setReviewModalOpen(false);
      alert('Değerlendirmeniz için teşekkür ederiz!');
    } else {
      alert(result.error.message);
    }
  };

  // Show review modal when order is completed
  useEffect(() => {
    if (order && (order.status === ORDER_STATUSES.COMPLETED || order.status === ORDER_STATUSES.SERVED) && !reviewSubmitted) {
      setReviewModalOpen(true);
    }
  }, [order, reviewSubmitted]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4 animate-pulse">🍽️</div>
            <p className="text-muted-foreground">Sipariş durumu yükleniyor...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-12 text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold mb-2">Hata</h3>
            <p className="text-muted-foreground">{error || 'Sipariş bulunamadı'}</p>
            <Button 
              onClick={() => router.push(branchSlug && tableNumber ? `/${branchSlug}/${tableNumber}` : `/?branch_id=${branchId}&table_id=${tableId}`)}
              className="mt-4"
            >
              Menüye Dön
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentStep = getStatusStep(order.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl mb-2">Sipariş Durumu</CardTitle>
          <CardDescription>Sipariş No: {order.order_number}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Progress Bar */}
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className={`flex flex-col items-center ${currentStep >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-2 ${currentStep >= 1 ? getStatusColor(order.status) : 'bg-gray-200'}`}>
                  🕒
                </div>
                <span className="text-sm font-medium">Sipariş Alındı</span>
              </div>
              
              <div className={`flex-1 h-2 mx-4 rounded ${currentStep >= 2 ? getStatusColor(order.status) : 'bg-gray-200'}`} />
              
              <div className={`flex flex-col items-center ${currentStep >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-2 ${currentStep >= 2 ? getStatusColor(order.status) : 'bg-gray-200'}`}>
                  ☕
                </div>
                <span className="text-sm font-medium">Hazırlanıyor</span>
              </div>
              
              <div className={`flex-1 h-2 mx-4 rounded ${currentStep >= 3 ? getStatusColor(order.status) : 'bg-gray-200'}`} />
              
              <div className={`flex flex-col items-center ${currentStep >= 3 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-2 ${currentStep >= 3 ? getStatusColor(order.status) : 'bg-gray-200'}`}>
                  🚀
                </div>
                <span className="text-sm font-medium">Masanıza Geliyor!</span>
              </div>
            </div>
          </div>

          {/* Current Status */}
          <div className="text-center">
            <div className={`inline-flex items-center gap-3 px-6 py-4 rounded-lg ${getStatusColor(order.status)} text-white`}>
              <span className="text-4xl">{getStatusIcon(order.status)}</span>
              <div className="text-left">
                <div className="text-sm opacity-90">Mevcut Durum</div>
                <div className="text-2xl font-bold">{getStatusLabel(order.status)}</div>
              </div>
            </div>
          </div>

          {/* Order Details */}
          <div className="bg-muted rounded-lg p-4">
            <h3 className="font-semibold mb-3">Sipariş Detayları</h3>
            <div className="space-y-2">
              {order.items?.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span>{item.product_name} x{item.quantity}</span>
                  <span className="font-medium">{((item.unit_price || 0) * item.quantity).toFixed(2)} ₺</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 flex justify-between items-center">
              <span className="font-semibold">Toplam</span>
              <span className="text-xl font-bold text-primary">{order.final_amount.toFixed(2)} ₺</span>
            </div>
          </div>

          {/* Action Button */}
          <Button 
            onClick={() => {
              if (branchSlug && tableNumber) {
                router.push(`/${branchSlug}/${tableNumber}`);
              } else {
                router.push('/');
              }
            }}
            className="w-full"
            size="lg"
          >
            Menüye Dön
          </Button>
        </CardContent>
      </Card>

      {/* Review Modal */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hizmetimizi Değerlendirin</DialogTitle>
            <DialogDescription>
              {reviewSubmitted 
                ? 'Değerlendirmeniz için teşekkür ederiz!' 
                : 'Hizmet kalitemizi geliştirmek için görüşlerinizi bizimle paylaşın'
              }
            </DialogDescription>
          </DialogHeader>
          {!reviewSubmitted ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Puanınız (1-5 Yıldız)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`text-3xl transition-all ${rating >= star ? 'text-yellow-500' : 'text-gray-300'}`}
                    >
                      ⭐
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Görüşleriniz</label>
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Hizmetimiz hakkında ne düşünüyorsunuz?"
                  rows={3}
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="text-6xl mb-4">🎉</div>
              <p className="text-lg font-medium">Değerlendirmeniz kaydedildi!</p>
            </div>
          )}
          <DialogFooter>
            {!reviewSubmitted && (
              <Button onClick={handleReviewSubmit} disabled={rating === 0}>
                Gönder
              </Button>
            )}
            <Button variant="outline" onClick={() => setReviewModalOpen(false)}>
              {reviewSubmitted ? 'Kapat' : 'Daha Sonra'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Yükleniyor...</div>}>
      <OrderStatusContent />
    </Suspense>
  );
}
