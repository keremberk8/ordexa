'use client';

import { useState, useEffect, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

function WaiterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cafeId = searchParams.get('cafe_id');
  
  const [serviceCalls, setServiceCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Play bell sound when new service call arrives
  const playBellSound = () => {
    const audio = new Audio('/sounds/bell.ogg');
    audio.play().catch(console.error);
  };

  useEffect(() => {
    if (!cafeId) {
      router.push('/admin/login');
      return;
    }

    const supabase = createClient();

    // Fetch initial service calls
    const fetchServiceCalls = async () => {
      const { data, error } = await supabase
        .from('service_calls')
        .select('*, tables(table_number, name)')
        .eq('cafe_id', cafeId)
        .in('status', ['pending', 'active'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching service calls:', error);
      } else {
        setServiceCalls(data || []);
      }
      setLoading(false);
    };

    fetchServiceCalls();

    // Subscribe to new service calls
    const channel = supabase
      .channel('service-calls')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'service_calls',
          filter: `cafe_id=eq.${cafeId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            playBellSound();
            setServiceCalls((prev) => [payload.new, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setServiceCalls((prev) =>
              prev.map((call) =>
                call.id === payload.new.id ? payload.new : call
              ).filter((call) => call.status !== 'resolved')
            );
          } else if (payload.eventType === 'DELETE') {
            setServiceCalls((prev) => prev.filter((call) => call.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cafeId, router]);

  const updateServiceCallStatus = async (callId: string, status: 'active' | 'resolved') => {
    const supabase = createClient();
    await supabase
      .from('service_calls')
      .update({ 
        status,
        ...(status === 'active' ? { acknowledged_at: new Date().toISOString() } : {}),
        ...(status === 'resolved' ? { completed_at: new Date().toISOString() } : {}),
      } as any)
      .eq('id', callId);
  };

  const getServiceCallIcon = (type: string) => {
    switch (type) {
      case 'waiter': return '🧑‍🍳';
      case 'bill_cash': return '💵';
      case 'bill_card': return '💳';
      default: return '🔔';
    }
  };

  const getServiceCallLabel = (type: string) => {
    switch (type) {
      case 'waiter': return 'Garson Çağırma';
      case 'bill_cash': return 'Nakit Ödeme';
      case 'bill_card': return 'Kartla Ödeme';
      default: return 'Hizmet Çağrısı';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge className="bg-yellow-500">Bekliyor</Badge>;
      case 'active': return <Badge className="bg-blue-500">Kabul Edildi</Badge>;
      case 'resolved': return <Badge className="bg-green-500">Tamamlandı</Badge>;
      default: return <Badge>{status}</Badge>;
    }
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
    <motion.div
      className="min-h-screen bg-background p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Garson Paneli</h1>
            <p className="text-muted-foreground">Realtime hizmet çağrıları</p>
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

        {serviceCalls.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="max-w-md mx-auto">
              <CardContent className="pt-12 text-center">
                <div className="text-6xl mb-4">🔔</div>
                <h3 className="text-xl font-semibold mb-2">Çağrı Yok</h3>
                <p className="text-muted-foreground">Yeni hizmet çağrıları burada görünecek</p>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {serviceCalls.map((call) => (
                <motion.div
                  key={call.id}
                  initial={{ opacity: 0, y: -50, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 100, scale: 0.9 }}
                  transition={{ 
                    type: 'spring',
                    stiffness: 300,
                    damping: 25,
                  }}
                  className={`relative ${
                    call.status === 'pending' 
                      ? 'ring-2 ring-yellow-500 ring-opacity-50 rounded-lg' 
                      : ''
                  }`}
                >
                  {call.status === 'pending' && (
                    <motion.div
                      className="absolute inset-0 rounded-lg"
                      animate={{
                        boxShadow: [
                          '0 0 0 0 rgba(234, 179, 8, 0.7)',
                          '0 0 0 10px rgba(234, 179, 8, 0)',
                        ],
                      }}
                      transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        repeatType: 'loop',
                      }}
                    />
                  )}
                  <Card className="border-l-4 border-l-primary relative">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="text-3xl">{getServiceCallIcon(call.call_type)}</div>
                          <div>
                            <CardTitle className="text-lg">{getServiceCallLabel(call.call_type)}</CardTitle>
                            <CardDescription>
                              Masa {call.tables?.table_number || call.tables?.name || 'Bilinmiyor'} • {new Date(call.created_at).toLocaleString('tr-TR')}
                            </CardDescription>
                          </div>
                        </div>
                        {getStatusBadge(call.status)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2">
                        {call.status === 'pending' && (
                          <Button
                            onClick={() => updateServiceCallStatus(call.id, 'active')}
                            size="sm"
                            className="bg-blue-500 hover:bg-blue-600"
                          >
                            Kabul Et
                          </Button>
                        )}
                        {call.status === 'active' && (
                          <Button
                            onClick={() => updateServiceCallStatus(call.id, 'resolved')}
                            size="sm"
                            className="bg-green-500 hover:bg-green-600"
                          >
                            Tamamla
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function WaiterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background p-8"><Skeleton className="h-8 w-48" /></div>}>
      <WaiterContent />
    </Suspense>
  );
}
