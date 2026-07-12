'use client';

import { useState, useEffect, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';

function WaiterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cafeId = searchParams.get('cafe_id');
  
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!cafeId) {
      router.push('/admin/login');
      return;
    }

    const supabase = createClient();

    // Fetch initial notifications
    const fetchNotifications = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('is_read', false)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching notifications:', error);
      } else {
        setNotifications(data || []);
      }
      setLoading(false);
    };

    fetchNotifications();

    // Subscribe to new notifications
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `cafe_id=eq.${cafeId}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cafeId, router]);

  const markAsRead = async (notificationId: string) => {
    const supabase = createClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  };

  const markAllAsRead = async () => {
    if (!cafeId) return;
    
    const supabase = createClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('cafe_id', cafeId)
      .eq('is_read', false);

    setNotifications([]);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Garson Paneli</h1>
            <p className="text-muted-foreground">Realtime sipariş bildirimleri</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push(`/admin/menu?cafe_id=${cafeId}`)}
            >
              📋 Menü
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push(`/admin/orders?cafe_id=${cafeId}`)}
            >
              📋 Siparişler
            </Button>
          </div>
        </div>

        {notifications.length > 0 && (
          <Button onClick={markAllAsRead} variant="outline">
            Tümünü Okundu İşaretle
          </Button>
        )}

        {notifications.length === 0 ? (
          <Card className="max-w-md mx-auto">
            <CardContent className="pt-12 text-center">
              <div className="text-6xl mb-4">🔔</div>
              <h3 className="text-xl font-semibold mb-2">Bildirim Yok</h3>
              <p className="text-muted-foreground">Yeni bildirimler burada görünecek</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <Card key={notification.id} className="border-l-4 border-l-primary">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{notification.title}</CardTitle>
                      <CardDescription>
                        {new Date(notification.created_at).toLocaleString('tr-TR')}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">Yeni</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">{notification.message}</p>
                  <Button onClick={() => markAsRead(notification.id)} size="sm">
                    Okundu İşaretle
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function WaiterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background p-8"><Skeleton className="h-8 w-48" /></div>}>
      <WaiterContent />
    </Suspense>
  );
}
